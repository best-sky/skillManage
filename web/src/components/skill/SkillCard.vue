<template>
  <article
    class="card"
    :class="{
      'in': mounted,
      'card--selected': selected,
      'card--disabled': !skill.enabled,
    }"
    :style="{ animationDelay: (delay || 0) + 's' }"
    @click="handleClick"
  >
    <div class="card-header">
      <a-checkbox
        v-if="selectMode"
        :checked="selected"
        @click.stop
        @change="$emit('selectToggle', skill)"
        class="select-checkbox"
      />
      <div class="path">/{{ displayName }}</div>
      <span v-if="!skill.enabled" class="disabled-badge">禁用</span>
    </div>

    <p class="desc">{{ displayDesc || '无描述' }}</p>

    <div class="tags">
      <span class="tag scope">{{ SCOPE_LABELS[skill.scope] || skill.scope }}</span>
      <span v-if="agentMeta" class="tag">
        <IconFont :name="agentMeta.icon" :size="12" :color="agentMeta.color" style="margin-right: 3px" />
        {{ agentMeta.name }}
      </span>
      <span v-if="skill.category && skill.category !== 'other'" class="tag">
        <IconFont :name="categoryMeta.icon" :size="12" style="margin-right: 3px" />
        {{ categoryMeta.name }}
      </span>
      <span class="tag">{{ SOURCE_LABELS[skill.source] || skill.source }}</span>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import type { Skill } from '../../types'
import {
  getAgentMeta,
  getCategoryMeta,
  SOURCE_LABELS,
  SCOPE_LABELS,
} from '../../utils/agents'
import IconFont from '../common/IconFont.vue'

const props = defineProps<{
  skill: Skill
  selectMode?: boolean
  selected?: boolean
  delay?: number
}>()

const emit = defineEmits<{
  click: [skill: Skill]
  selectToggle: [skill: Skill]
}>()

const mounted = ref(false)

onMounted(() => {
  requestAnimationFrame(() => { mounted.value = true })
})

function asText(v: unknown): string {
  if (v == null) return ''
  if (typeof v === 'string') return v
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  try { return JSON.stringify(v) } catch { return '[object]' }
}

const displayName = computed(() => asText(props.skill.name))
const displayDesc = computed(() => asText(props.skill.description))
const agentMeta = computed(() => getAgentMeta(props.skill.agent))
const categoryMeta = computed(() => getCategoryMeta(props.skill.category))

const handleClick = (e: MouseEvent) => {
  const el = (e.currentTarget as HTMLElement)
  const r = document.createElement('span')
  r.className = 'ripple'
  const rect = el.getBoundingClientRect()
  const size = Math.max(rect.width, rect.height)
  r.style.width = r.style.height = size + 'px'
  r.style.left = (e.clientX - rect.left - size / 2) + 'px'
  r.style.top = (e.clientY - rect.top - size / 2) + 'px'
  el.appendChild(r)
  r.addEventListener('animationend', () => r.remove())

  if (props.selectMode) {
    emit('selectToggle', props.skill)
  } else {
    emit('click', props.skill)
  }
}
</script>

<style scoped>
.card {
  background-color: var(--card);
  background-image:
    var(--paper),
    repeating-linear-gradient(125deg, transparent, transparent 2px, rgba(237, 228, 218, 0.15) 2px, rgba(237, 228, 218, 0.15) 3px);
  border-radius: 6px;
  padding: 20px 20px 18px;
  border: 1px solid rgba(45, 42, 38, 0.05);
  box-shadow: 0 1px 3px rgba(45, 42, 38, 0.04), 0 8px 28px rgba(45, 42, 38, 0.04);
  opacity: 0;
  transform: scale(0.96) translateY(12px);
  transition: transform 0.5s var(--spring), box-shadow 0.4s, border-color 0.3s;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  height: 100%;
}

.card::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 0;
  background: linear-gradient(to top, rgba(155, 44, 44, 0.04), transparent);
  transition: height 0.5s var(--smooth);
}

.card:hover::after {
  height: 60%;
}

.card.in {
  animation: cardIn 0.8s var(--spring) forwards;
}

.card:hover {
  transform: translateY(-6px) scale(1.01);
  box-shadow: 0 8px 24px rgba(45, 42, 38, 0.08), 0 20px 48px rgba(45, 42, 38, 0.06);
  border-color: rgba(155, 44, 44, 0.12);
}

.card:active {
  transform: translateY(-2px) scale(0.99);
}

.card--selected {
  border-color: var(--accent) !important;
  box-shadow: 0 0 0 2px rgba(155, 44, 44, 0.15);
}

.card--disabled {
  opacity: 0.55;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.select-checkbox {
  flex-shrink: 0;
}

.path {
  font-family: var(--font-serif);
  font-weight: 600;
  font-size: 15px;
  color: var(--indigo);
  letter-spacing: 0.02em;
  transition: color 0.3s;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.card:hover .path {
  color: var(--accent);
}

.disabled-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(155, 44, 44, 0.08);
  color: var(--accent);
  flex-shrink: 0;
}

.desc {
  font-size: 13px;
  color: var(--muted);
  margin: 0 0 14px;
  line-height: 1.7;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 36px;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag {
  font-size: 11px;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(237, 228, 218, 0.55);
  color: #6B6560;
  border: 1px solid rgba(45, 42, 38, 0.06);
  transition: transform 0.3s var(--spring), background 0.3s;
}

.tag:hover {
  transform: scale(1.06);
  background: rgba(237, 228, 218, 0.8);
}

.tag.scope {
  background: rgba(155, 44, 44, 0.09);
  color: #7A2B2B;
}

.tag.scope:hover {
  background: rgba(155, 44, 44, 0.16);
}
</style>
