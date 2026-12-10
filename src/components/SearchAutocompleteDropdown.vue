<script setup>
import { resolveImage } from '@/utils/image'
import { formatPrice } from '@/utils/format'

defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  query: {
    type: String,
    default: '',
  },
  products: {
    type: Array,
    default: () => [],
  },
  categories: {
    type: Array,
    default: () => [],
  },
  activeIndex: {
    type: Number,
    default: -1,
  },
  showViewAll: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['select-product', 'select-category', 'view-all'])
</script>

<template>
  <div v-if="visible" class="autocomplete-dropdown" role="listbox">
    <template v-if="categories.length > 0 || products.length > 0">
      <div v-if="categories.length > 0" class="autocomplete-section">
        <div class="autocomplete-section-label">Categorías</div>
        <div class="autocomplete-categories">
          <button
            v-for="categoryItem in categories"
            :key="categoryItem.id || categoryItem.slug"
            type="button"
            class="autocomplete-category-chip"
            @mousedown.prevent="emit('select-category', categoryItem)"
          >
            {{ categoryItem.name }}
          </button>
        </div>
      </div>

      <div v-if="products.length > 0" class="autocomplete-section">
        <div class="autocomplete-section-label">Productos</div>
        <button
          v-for="(productItem, itemIndex) in products"
          :key="productItem.id"
          type="button"
          class="autocomplete-item"
          :class="{ active: itemIndex === activeIndex }"
          role="option"
          :aria-selected="itemIndex === activeIndex"
          @mousedown.prevent="emit('select-product', productItem)"
        >
          <img
            v-if="productItem.image"
            :src="resolveImage(productItem.image)"
            :alt="productItem.name"
            class="autocomplete-thumb"
          />
          <div v-else class="autocomplete-thumb-placeholder"></div>

          <div class="autocomplete-info">
            <span class="autocomplete-name">{{ productItem.name }}</span>
            <span v-if="productItem.categoryName" class="autocomplete-cat">
              {{ productItem.categoryName }}
            </span>
          </div>

          <div class="autocomplete-price-box">
            <span class="autocomplete-price">{{ formatPrice(productItem.price) }}</span>
            <span
              v-if="Number(productItem.oldPrice) > Number(productItem.price)"
              class="autocomplete-old-price"
            >
              {{ formatPrice(productItem.oldPrice) }}
            </span>
          </div>
        </button>
      </div>

      <button
        v-if="showViewAll && products.length > 0"
        type="button"
        class="autocomplete-footer-btn"
        @mousedown.prevent="emit('view-all')"
      >
        Ver todos los resultados para "{{ query.trim() }}" →
      </button>
    </template>

    <div v-else class="autocomplete-empty">
      Sin resultados para "{{ query.trim() }}"
    </div>
  </div>
</template>

<style scoped>
.autocomplete-dropdown {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  background: #ffffff;
  border: 1px solid #111111;
  border-radius: 0;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.14);
  z-index: 80;
  max-height: 390px;
  overflow-y: auto;
  text-align: left;
}

.autocomplete-section + .autocomplete-section {
  border-top: 1px solid #ececef;
}

.autocomplete-section-label {
  padding: 9px 14px 6px;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #71717a;
}

.autocomplete-categories {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 2px 14px 12px;
}

.autocomplete-category-chip {
  padding: 5px 10px;
  background: #fafafa;
  border: 1px solid #d4d4d8;
  border-radius: 0;
  font-size: 12px;
  font-weight: 600;
  color: #111111;
  cursor: pointer;
  transition: all 0.15s ease;
}

.autocomplete-category-chip:hover {
  background: #111111;
  border-color: #111111;
  color: #ffffff;
}

.autocomplete-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: #ffffff;
  border: none;
  border-top: 1px solid #f4f4f5;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s ease;
}

.autocomplete-item:hover,
.autocomplete-item.active {
  background: #f4f4f5;
}

.autocomplete-thumb,
.autocomplete-thumb-placeholder {
  width: 42px;
  height: 42px;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid #e4e4e7;
  background: #fafafa;
}

.autocomplete-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.autocomplete-name {
  font-size: 13px;
  font-weight: 600;
  color: #111111;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.autocomplete-cat {
  font-size: 11px;
  color: #71717a;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.autocomplete-price-box {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
  gap: 1px;
}

.autocomplete-price {
  font-size: 13px;
  font-weight: 700;
  color: #111111;
}

.autocomplete-old-price {
  font-size: 11px;
  color: #a1a1aa;
  text-decoration: line-through;
}

.autocomplete-footer-btn {
  width: 100%;
  padding: 11px 14px;
  background: #111111;
  color: #ffffff;
  border: none;
  border-top: 1px solid #111111;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.03em;
  text-align: center;
  cursor: pointer;
  transition: background 0.15s ease;
}

.autocomplete-footer-btn:hover {
  background: #27272a;
}

.autocomplete-empty {
  padding: 18px 14px;
  font-size: 13px;
  color: #71717a;
  text-align: center;
}
</style>
