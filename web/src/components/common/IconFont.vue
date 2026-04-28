<template>
  <svg class="icon-font" :class="[sizeClass, colorClass]" :style="iconStyle" aria-hidden="true">
    <use :xlink:href="`#icon-${name}`" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  name: string
  size?: number | string
  color?: string
}>(), {
  size: 16,
})

const sizeClass = computed(() => {
  if (typeof props.size === 'string') return `icon-${props.size}`
  return ''
})

const colorClass = computed(() => {
  if (props.color === 'accent') return 'icon-accent'
  if (props.color === 'muted') return 'icon-muted'
  if (props.color === 'success') return 'icon-success'
  if (props.color === 'danger') return 'icon-danger'
  return ''
})

const iconStyle = computed(() => {
  const s: Record<string, string> = {}
  if (typeof props.size === 'number') {
    s.width = `${props.size}px`
    s.height = `${props.size}px`
  }
  if (props.color && !['accent', 'muted', 'success', 'danger'].includes(props.color)) {
    s.color = props.color
  }
  return s
})
</script>

<style>
.icon-font {
  display: inline-block;
  vertical-align: -0.15em;
  fill: currentColor;
  overflow: hidden;
  flex-shrink: 0;
}

.icon-font.icon-sm { width: 14px; height: 14px; }
.icon-font.icon-md { width: 18px; height: 18px; }
.icon-font.icon-lg { width: 24px; height: 24px; }
.icon-font.icon-xl { width: 32px; height: 32px; }

.icon-font.icon-accent { color: var(--accent); }
.icon-font.icon-muted { color: var(--muted); }
.icon-font.icon-success { color: #38a169; }
.icon-font.icon-danger { color: #c53030; }
</style>
