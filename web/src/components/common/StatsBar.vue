<template>
  <section class="stats-section" ref="statsRef">
    <div
      v-for="(card, i) in cards"
      :key="card.label"
      class="stat"
      :class="{ 'in': visible }"
      :style="{ animationDelay: (i * 0.15) + 's' }"
    >
      <div class="stat-num" :ref="(el) => numRefs[i] = el as HTMLElement">0</div>
      <div class="stat-label">{{ card.label }}</div>
      <div class="stat-bar">
        <div class="stat-bar-fill" :style="{ '--fill': card.fill + '%' }"></div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, watch, nextTick } from 'vue'
import type { Stats, Project } from '../../types'

const props = defineProps<{
  stats: Stats
  projects: Project[]
}>()

const statsRef = ref<HTMLElement>()
const numRefs = ref<(HTMLElement | null)[]>([])
const visible = ref(false)
let animated = false

const maxVal = computed(() => Math.max(props.stats.total, 1))

const cards = computed(() => [
  { label: '已注册技能', value: props.stats.total, fill: Math.min((props.stats.total / 200) * 100, 100) },
  { label: '全局', value: props.stats.global, fill: Math.min((props.stats.global / maxVal.value) * 100, 100) },
  { label: '项目级', value: props.stats.project, fill: Math.min((props.stats.project / maxVal.value) * 100, 100) },
  { label: '项目数', value: props.projects.length, fill: Math.min((props.projects.length / 10) * 100, 100) },
])

function animateCount(el: HTMLElement | null, target: number, duration = 1200) {
  if (!el || target === 0) { if (el) el.textContent = '0'; return }
  const start = performance.now()
  function tick(now: number) {
    const t = Math.min((now - start) / duration, 1)
    const eased = 1 - Math.pow(1 - t, 3)
    el!.textContent = String(Math.round(eased * target))
    if (t < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function triggerAnimation() {
  if (animated) return
  animated = true
  visible.value = true
  nextTick(() => {
    cards.value.forEach((c, i) => {
      setTimeout(() => animateCount(numRefs.value[i], c.value), i * 150)
    })
  })
}

onMounted(() => {
  if (!statsRef.value) return
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          triggerAnimation()
          obs.unobserve(entry.target)
        }
      })
    },
    { threshold: 0.3 },
  )
  obs.observe(statsRef.value)
})

watch(() => props.stats.total, () => {
  if (visible.value) {
    cards.value.forEach((c, i) => {
      const el = numRefs.value[i]
      if (el) el.textContent = String(c.value)
    })
  }
})
</script>

<style scoped>
.stats-section {
  display: grid;
  grid-template-columns: 1.35fr 0.95fr 1.15fr 0.85fr;
  gap: 8px 24px;
  padding: 32px 0 24px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 8px;
}

.stat {
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(45, 42, 38, 0.06);
  opacity: 0;
  transform: translateY(20px);
}

.stat.in {
  animation: statIn 1s var(--smooth) forwards;
}

.stat-num {
  font-family: var(--font-serif);
  font-weight: 600;
  font-size: clamp(1.85rem, 4vw, 2.6rem);
  color: var(--ink);
  letter-spacing: 0.02em;
  line-height: 1.15;
  transition: color 0.4s;
}

.stat:hover .stat-num {
  color: var(--accent);
}

.stat-label {
  margin-top: 8px;
  font-size: 12px;
  color: var(--muted);
  letter-spacing: 0.06em;
}

.stat-bar {
  margin-top: 10px;
  height: 2px;
  background: rgba(45, 42, 38, 0.06);
  border-radius: 1px;
  overflow: hidden;
}

.stat-bar-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 1px;
  width: 0;
  transition: width 1.2s var(--smooth);
}

.stat.in .stat-bar-fill {
  width: var(--fill);
}

@media (max-width: 780px) {
  .stats-section {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
