import csv
import json
import re
from pathlib import Path
from sys import argv

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = {
    'Холодные закуски': 14,
    'Салаты': 10,
    'Горячие закуски': 5,
    'Горячие блюда': 5,
    'Гарниры': 5,
}


def read_menu(source):
    import pdfplumber

    menu = {name: [] for name in CATEGORIES}
    with pdfplumber.open(source) as pdf:
        for page in pdf.pages:
            # The supplied A4 template uses ruled rows and three fixed columns.
            headers = []
            for rect in page.rects:
                box = (rect['x0'], rect['top'], rect['x1'], rect['bottom'])
                heading = page.crop(box).extract_text() or ''
                if 'БЛЮДО / СОСТАВ' not in heading or 'ЦЕНА' not in heading:
                    continue
                title = page.crop((35, 86, 385, rect['top'])).extract_text_lines()[-1]
                name = title['text'].split(' · ')[0]
                if name not in menu:
                    raise ValueError(f'Неизвестный раздел: {name}')
                headers.append((rect['bottom'], title['top'], name))

            rules = sorted(line['top'] for line in page.lines
                           if abs(line['top'] - line['bottom']) < .2 and line['width'] > 500)
            if not headers or not rules:
                raise ValueError(f'На странице {page.page_number} не найдена таблица меню')
            for index, (top, _, name) in enumerate(headers):
                limit = headers[index + 1][1] if index + 1 < len(headers) else rules[-1]
                for bottom in (rule for rule in rules if top < rule < limit):
                    row = page.crop((36, top, 559, bottom))
                    dish = row.crop((36, top, 386, bottom))
                    bold = dish.filter(lambda char: 'Bold' in char.get('fontname', ''))
                    regular = dish.filter(lambda char: 'Bold' not in char.get('fontname', ''))
                    title = ' '.join((bold.extract_text() or '').split())
                    description = ' '.join((regular.extract_text() or '').split())
                    portion = ''.join((row.crop((386, top, 481, bottom)).extract_text() or '').split())
                    price = ''.join((row.crop((481, top, 559, bottom)).extract_text() or '').split())
                    if not title or not re.fullmatch(r'\d+(?:/\d+)*', portion) or not re.fullmatch(r'[1-9]\d{0,6}', price):
                        raise ValueError(f'Не удалось прочитать блюдо на странице {page.page_number}: {title}')
                    menu[name].append({'name': title, 'description': description, 'portion': portion, 'price': int(price)})
                    top = bottom

    groups = [{'name': name, 'dishes': dishes} for name, dishes in menu.items()]
    if {group['name']: len(group['dishes']) for group in groups} != CATEGORIES:
        raise ValueError('Число блюд отличается от утверждённого меню')
    names = [dish['name'] for group in groups for dish in group['dishes']]
    if len(set(names)) != len(names):
        raise ValueError('В PDF повторяются названия блюд')
    return {'groups': groups}


def apply_price_list(source, menu):
    dishes = {dish['name']: dish for group in menu['groups'] for dish in group['dishes']}
    updated = set()
    with source.open(encoding='utf-8-sig', newline='') as file:
        rows = csv.DictReader(file, delimiter=';')
        if rows.fieldnames != ['Название', 'Выход, г', 'Цена, ₽']:
            raise ValueError('В прайсе должны быть колонки «Название», «Выход, г», «Цена, ₽»')
        for row in rows:
            name, portion, price = (row.get(column, '') for column in rows.fieldnames)
            if name not in dishes or name in updated or not re.fullmatch(r'[1-9]\d*(?:/[1-9]\d*)*', portion or '') \
                    or not re.fullmatch(r'[1-9]\d{0,6}', price or ''):
                raise ValueError(f'Некорректная или повторная позиция в прайсе: {name}')
            dishes[name].update(portion=portion, price=int(price))
            updated.add(name)
    if updated != dishes.keys():
        raise ValueError('В прайсе отсутствуют позиции: ' + ', '.join(sorted(dishes.keys() - updated)))
    return menu


def main():
    source = Path(argv[1]) if len(argv) > 1 else ROOT / 'menu' / 'banquet-prices.csv'
    output = Path(argv[2]) if len(argv) > 2 else ROOT / 'dist' / 'banquet-menu.json'
    previous = json.loads(output.read_text(encoding='utf-8')) if output.exists() else None
    if source.suffix.lower() == '.csv':
        base = previous if previous is not None else json.loads((ROOT / 'dist' / 'banquet-menu.json').read_text(encoding='utf-8'))
        menu = apply_price_list(source, base)
    else:
        menu = read_menu(source)
    if previous is not None:
        names = lambda data: {group['name']: {dish['name'] for dish in group['dishes']} for group in data['groups']}
        if names(previous) != names(menu):
            raise ValueError('Названия блюд изменились. Проверьте PDF перед публикацией')
    output.write_text(json.dumps(menu, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
