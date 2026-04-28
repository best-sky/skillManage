<template>
  <div class="skill-grid">
    <template v-if="groupBy === 'none'">
      <div class="card-grid">
        <div
          v-for="(skill, i) in skills"
          :key="skill.id"
          class="grid-cell"
          :class="getCellClass(i)"
        >
          <SkillCard
            :skill="skill"
            :select-mode="selectMode"
            :selected="selectedIds.has(skill.id)"
            :delay="0.08 + i * 0.06"
            @click="(s) => $emit('skillClick', s)"
            @select-toggle="(s) => $emit('selectToggle', s)"
          />
        </div>
      </div>
    </template>

    <template v-else>
      <div v-for="group in groups" :key="group.label" class="skill-group">
        <div class="group-header">
          <IconFont :name="group.icon" :size="16" class="group-icon" />
          <span class="group-label">{{ group.label }}</span>
          <span class="group-count">{{ group.skills.length }}</span>
          <div class="group-line"></div>
        </div>
        <div class="card-grid">
          <div
            v-for="(skill, i) in group.skills"
            :key="skill.id"
            class="grid-cell"
            :class="getCellClass(i)"
          >
            <SkillCard
              :skill="skill"
              :select-mode="selectMode"
              :selected="selectedIds.has(skill.id)"
              :delay="0.08 + i * 0.06"
              @click="(s) => $emit('skillClick', s)"
              @select-toggle="(s) => $emit('selectToggle', s)"
            />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Skill, GroupBy } from '../../types'
import { SCOPE_LABELS, getCategoryMeta, SOURCE_LABELS } from '../../utils/agents'
import SkillCard from './SkillCard.vue'
import IconFont from '../common/IconFont.vue'

const props = defineProps<{
  skills: Skill[]
  groupBy: GroupBy
  selectMode: boolean
  selectedIds: Set<string>
}>()

defineEmits<{
  skillClick: [skill: Skill]
  selectToggle: [skill: Skill]
}>()

const SPAN_PATTERN = [
  'span-8', 'span-4',
  'span-5', 'span-7',
  'span-6', 'span-6',
]

function getCellClass(index: number): string {
  return SPAN_PATTERN[index % SPAN_PATTERN.length]
}

interface SkillGroup {
  label: string
  icon: string
  skills: Skill[]
}

const groups = computed<SkillGroup[]>(() => {
  if (props.groupBy === 'none') return []

  const map = new Map<string, Skill[]>()

  for (const skill of props.skills) {
    let key: string
    if (props.groupBy === 'scope') key = skill.scope
    else if (props.groupBy === 'source') key = skill.source
    else key = skill.category || 'other'

    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(skill)
  }

  return Array.from(map.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .map(([key, skills]) => {
      let label: string
      let icon: string

      if (props.groupBy === 'scope') {
        label = SCOPE_LABELS[key] || key
        icon = key === 'global' ? 'global' : key === 'project' ? 'folder' : 'plugin'
      } else if (props.groupBy === 'source') {
        label = SOURCE_LABELS[key] || key
        icon = key === 'newmax' ? 'source-newmax' : key === 'agents' ? 'source-agents' : key === 'local' ? 'source-local' : 'agent-other'
      } else {
        const meta = getCategoryMeta(key)
        label = meta.name
        icon = meta.icon
      }

      return { label, icon, skills }
    })
})
</script>

<style scoped>
.card-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 16px;
}

.grid-cell {
  min-width: 0;
}

.span-8 { grid-column: span 8; }
.span-4 { grid-column: span 4; }
.span-5 { grid-column: span 5; }
.span-7 { grid-column: span 7; }
.span-6 { grid-column: span 6; }

.skill-group {
  margin-bottom: 32px;
}

.group-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  padding-bottom: 10px;
}

.group-icon {
  color: var(--accent);
  flex-shrink: 0;
}

.group-label {
  font-family: var(--font-serif);
  font-size: 15px;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: 0.04em;
}

.group-count {
  font-size: 12px;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
}

.group-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(to right, var(--line), transparent);
}

@media (max-width: 720px) {
  .card-grid {
    grid-template-columns: 1fr;
  }
  .grid-cell,
  .span-8, .span-4, .span-5, .span-7, .span-6 {
    grid-column: span 1;
  }
}

@media (min-width: 721px) and (max-width: 960px) {
  .span-8 { grid-column: span 7; }
  .span-4 { grid-column: span 5; }
  .span-5 { grid-column: span 6; }
  .span-7 { grid-column: span 6; }
}
</style>
