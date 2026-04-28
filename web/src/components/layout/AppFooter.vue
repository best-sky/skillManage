<template>
  <footer class="app-footer">
    <div class="quote" ref="quoteRef" :class="{ 'in': quoteVisible }">
      <div class="quote-line"></div>
      <div class="quote-text">「技可进乎道，艺可通乎神」</div>
    </div>
    <div class="footer-text">Skill Hub V2 · 东方思辨</div>
  </footer>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

const quoteRef = ref<HTMLElement>()
const quoteVisible = ref(false)

onMounted(() => {
  if (!quoteRef.value) return
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          quoteVisible.value = true
          obs.unobserve(entry.target)
        }
      })
    },
    { threshold: 0.5 },
  )
  obs.observe(quoteRef.value)
})
</script>

<style scoped>
.app-footer {
  padding: 0 28px 48px;
  max-width: 1200px;
  margin: 0 auto;
  background: transparent;
}

.quote {
  text-align: center;
  margin-top: 48px;
  padding-top: 28px;
  opacity: 0;
  transform: translateY(10px);
}

.quote.in {
  animation: fadeUp 1.2s var(--smooth) forwards;
}

.quote-line {
  width: 120px;
  height: 1px;
  margin: 0 auto 16px;
  background: linear-gradient(to right, transparent, var(--muted), transparent);
  opacity: 0.3;
}

.quote-text {
  font-family: var(--font-serif);
  font-size: 14px;
  color: var(--muted);
  letter-spacing: 0.2em;
  font-style: italic;
}

.footer-text {
  margin-top: 16px;
  text-align: center;
  font-size: 11px;
  color: var(--muted);
  letter-spacing: 0.08em;
}
</style>
