export function normalizeSearchText(rawText) {
  return String(rawText || '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function buildSearchSuggestions(
  productsList = [],
  categoriesList = [],
  rawQuery = '',
  maxProducts = 6,
  maxCategories = 3,
) {
  const normalizedQuery = normalizeSearchText(rawQuery)
  if (!normalizedQuery) {
    return { products: [], categories: [] }
  }

  const scoredProducts = []

  for (const productItem of productsList || []) {
    if ((Number(productItem.stock) || 0) <= 0) {
      continue
    }

    const normalizedName = normalizeSearchText(productItem.name)
    const normalizedCategoryName = normalizeSearchText(productItem.categoryName)
    const normalizedCategorySlug = normalizeSearchText(productItem.category)
    const normalizedDescription = normalizeSearchText(productItem.description)

    let matchRank = -1

    if (normalizedName.startsWith(normalizedQuery)) {
      matchRank = 0
    } else if (normalizedName.includes(normalizedQuery)) {
      matchRank = 1
    } else if (
      normalizedCategoryName.includes(normalizedQuery) ||
      normalizedCategorySlug.includes(normalizedQuery)
    ) {
      matchRank = 2
    } else if (normalizedDescription.includes(normalizedQuery)) {
      matchRank = 3
    }

    if (matchRank !== -1) {
      scoredProducts.push({ productItem, matchRank })
    }
  }

  scoredProducts.sort((firstEntry, secondEntry) => {
    if (firstEntry.matchRank !== secondEntry.matchRank) {
      return firstEntry.matchRank - secondEntry.matchRank
    }
    return String(firstEntry.productItem.name || '').localeCompare(
      String(secondEntry.productItem.name || ''),
    )
  })

  const matchedProducts = scoredProducts
    .slice(0, maxProducts)
    .map((scoredEntry) => scoredEntry.productItem)

  const matchedCategories = (categoriesList || [])
    .filter((categoryItem) => {
      const normalizedCategoryName = normalizeSearchText(categoryItem.name)
      const normalizedCategorySlug = normalizeSearchText(categoryItem.slug)
      return (
        normalizedCategoryName.includes(normalizedQuery) ||
        normalizedCategorySlug.includes(normalizedQuery)
      )
    })
    .slice(0, maxCategories)

  return {
    products: matchedProducts,
    categories: matchedCategories,
  }
}
