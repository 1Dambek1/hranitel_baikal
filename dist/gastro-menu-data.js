const portionNumber = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

function safePhoto(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && url.hostname.endsWith('.selstorage.ru')) return url.href;
  } catch { /* A dish may lack a photo. */ }
  return '';
}

export function menuGroups(data) {
  const categories = data?.result?.itemCategories;
  if (!Array.isArray(categories)) throw new Error('Menu is unavailable');
  return categories.flatMap(group => {
    if (group.isHidden || typeof group.name !== 'string' || !Array.isArray(group.items)) return [];
    const dishes = group.items.flatMap(item => {
      if (item.isHidden || typeof item.name !== 'string' || !Array.isArray(item.itemSizes)) return [];
      const visible = item.itemSizes.filter(size => !size.isHidden);
      const size = visible.find(itemSize => itemSize.isDefault) ?? visible[0];
      const price = size?.prices?.find(entry => Number.isFinite(entry.price))?.price;
      if (price === undefined || price < 0) return [];
      const image = size.buttonImage;
      const name = item.name.trim().replace(/[,\s]+\d+\s*(?:г(?:р)?|мл)\.?$/iu, '');
      const unit = size.measureUnitType === 'MILLILITER' ? 'мл' : 'г';
      const id = JSON.stringify([item.id ?? item.itemId ?? [group.name, item.name], size.id ?? size.itemSizeId ?? size.portionWeightGrams]);
      return [{ id, productId: item.itemId, productSizeId: size.sizeId ?? null,
        name, price, portion: size.portionWeightGrams > 0 ? portionNumber.format(size.portionWeightGrams) + ' ' + unit : '',
        description: typeof item.description === 'string' ? item.description.trim() : '',
        thumbnail: safePhoto(image?.['254x196x100.webp']) || safePhoto(image?.src),
        photo: safePhoto(image?.src),
      }];
    });
    dishes.sort((left, right) => Number(Boolean(right.thumbnail)) - Number(Boolean(left.thumbnail)));
    return dishes.length ? [{ name: group.name, dishes }] : [];
  });
}
