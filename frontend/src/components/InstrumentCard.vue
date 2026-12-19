<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import type { Instrument } from '../types/api'
import { formatMoney, getRentalPrice, isBeneficiaryUser } from '../utils/rentals'

const props = defineProps<{
  instrument: Instrument
}>()

const router = useRouter()
const auth = useAuthStore()

const isBeneficiary = computed(() =>
  isBeneficiaryUser((auth.user as { id?: number } | null)?.id),
)
const rentalPrice = computed(() => getRentalPrice(props.instrument.type, isBeneficiary.value))

function openInstrument() {
  router.push({ name: 'instrument', params: { id: props.instrument.id } })
}
</script>

<template>
  <article
    class="product-card product-card--clickable"
    role="button"
    tabindex="0"
    @click="openInstrument"
    @keydown.enter="openInstrument"
  >
    <div class="product-image">
      <img v-if="instrument.url_image" :src="instrument.url_image" :alt="instrument.name" />
      <span v-else class="product-image-placeholder">Нет фото</span>
    </div>

    <h3 class="product-card-name">{{ instrument.name }}</h3>
    <p class="product-card-category muted">{{ instrument.type }}</p>

    <div class="product-card-bottom">
      <span :class="['stock', instrument.status === 'В наличии' ? '' : 'out']">
        {{ instrument.status }}
      </span>
      <span v-if="isBeneficiary" class="rental-free">Бесплатно (льгота)</span>
      <span v-else class="muted">{{ formatMoney(rentalPrice) }} / мес.</span>
    </div>

    <div v-if="$slots.default" class="product-card-actions" @click.stop>
      <slot />
    </div>
  </article>
</template>