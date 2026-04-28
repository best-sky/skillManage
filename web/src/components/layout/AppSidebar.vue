<template>
  <aside class="aside-nav">
    <!-- 层级 -->
    <div class="nav-section">
      <div class="nav-title">层级</div>
      <nav>
        <a
          v-for="item in scopeItems"
          :key="item.value"
          href="#"
          :class="{ active: scopeFilter === item.value }"
          @click.prevent="$emit('scopeChange', item.value)"
        >
          <span>{{ item.label }}</span>
          <span class="nav-count">{{ item.count }}</span>
        </a>
      </nav>
    </div>

    <!-- Agent 类型 -->
    <div class="nav-section">
      <div class="nav-title">AGENT</div>
      <nav>
        <a
          href="#"
          :class="{ active: agentFilter === 'all' }"
          @click.prevent="$emit('agentChange', 'all')"
        >
          <span>全部</span>
          <span class="nav-count">{{ stats.total }}</span>
        </a>
        <a
          v-for="item in agentItems"
          :key="item.value"
          href="#"
          :class="{ active: agentFilter === item.value }"
          @click.prevent="$emit('agentChange', item.value)"
        >
          <span class="nav-icon-label"><IconFont :name="item.icon" :size="14" :color="item.color" /> {{ item.label }}</span>
          <span class="nav-count">{{ item.count }}</span>
        </a>
      </nav>
    </div>

    <!-- 分类 -->
    <div v-if="categoryItems.length > 0" class="nav-section">
      <div class="nav-title">分类</div>
      <nav>
        <a
          href="#"
          :class="{ active: categoryFilter === 'all' }"
          @click.prevent="$emit('categoryChange', 'all')"
        >
          <span>全部</span>
          <span class="nav-count">{{ stats.total }}</span>
        </a>
        <a
          v-for="item in categoryItems"
          :key="item.value"
          href="#"
          :class="{ active: categoryFilter === item.value }"
          @click.prevent="$emit('categoryChange', item.value)"
        >
          <span class="nav-icon-label"><IconFont :name="item.icon" :size="14" /> {{ item.label }}</span>
          <span class="nav-count">{{ item.count }}</span>
        </a>
      </nav>
    </div>

    <!-- 来源 -->
    <div class="nav-section">
      <div class="nav-title">来源</div>
      <nav>
        <a
          href="#"
          :class="{ active: sourceFilter === 'all' }"
          @click.prevent="$emit('sourceChange', 'all')"
        >
          <span>全部</span>
        </a>
        <a
          v-for="item in sourceItems"
          :key="item.value"
          href="#"
          :class="{ active: sourceFilter === item.value }"
          @click.prevent="$emit('sourceChange', item.value)"
        >
          <span>{{ item.label }}</span>
          <span class="nav-count">{{ item.count }}</span>
        </a>
      </nav>
    </div>

    <!-- 项目 -->
    <div v-if="projects.length > 0" class="nav-section">
      <div class="nav-title">项目</div>
      <nav>
        <a
          href="#"
          :class="{ active: projectFilter === 'all' }"
          @click.prevent="$emit('projectChange', 'all')"
        >
          <span>全部</span>
        </a>
        <a
          v-for="p in projects"
          :key="p.path"
          href="#"
          :class="{ active: projectFilter === p.path }"
          @click.prevent="$emit('projectChange', p.path)"
        >
          <span>{{ p.name }}</span>
          <span class="nav-count">{{ p.skillCount }}</span>
        </a>
      </nav>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Stats, Project } from '../../types'
import { AGENT_ORDER, getAgentMeta, SOURCE_LABELS, getCategoryMeta } from '../../utils/agents'
import IconFont from '../common/IconFont.vue'

const props = defineProps<{
  stats: Stats
  projects: Project[]
  scopeFilter: string
  sourceFilter: string
  agentFilter: string
  categoryFilter: string
  projectFilter: string
}>()

defineEmits<{
  scopeChange: [value: string]
  sourceChange: [value: string]
  agentChange: [value: string]
  categoryChange: [value: string]
  projectChange: [value: string]
}>()

const scopeItems = computed(() => [
  { value: 'all', label: '全部', count: props.stats.total },
  { value: 'global', label: '全局', count: props.stats.global },
  { value: 'project', label: '项目级', count: props.stats.project },
])

const agentItems = computed(() => {
  const byAgent = props.stats.byAgent || {}
  const seen = new Set<string>()
  const items: { value: string; label: string; icon: string; color: string; count: number }[] = []

  for (const id of AGENT_ORDER) {
    const count = byAgent[id] || 0
    if (count > 0) {
      const meta = getAgentMeta(id)
      items.push({ value: meta.id, label: meta.name, icon: meta.icon, color: meta.color, count })
      seen.add(id)
    }
  }

  for (const [id, count] of Object.entries(byAgent)) {
    if (seen.has(id) || count <= 0) continue
    const meta = getAgentMeta(id)
    items.push({ value: meta.id, label: meta.name, icon: meta.icon, color: meta.color, count })
  }

  return items
})

const sourceItems = computed(() =>
  Object.entries(props.stats.bySource)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({
      value: k,
      label: SOURCE_LABELS[k] || k,
      count: v,
    })),
)

const categoryItems = computed(() =>
  Object.entries(props.stats.byCategory || {})
    .sort((a, b) => b[1] - a[1])
    .map(([catId, count]) => {
      const meta = getCategoryMeta(catId)
      return { value: catId, label: meta.name, icon: meta.icon, count }
    }),
)
</script>

<style scoped>
.aside-nav {
  position: sticky;
  top: 80px;
  width: 180px;
  flex-shrink: 0;
}

.nav-section {
  margin-bottom: 20px;
}

.nav-section:last-child {
  margin-bottom: 0;
}

.nav-title {
  font-size: 11px;
  letter-spacing: 0.14em;
  color: var(--muted);
  margin-bottom: 8px;
  font-weight: 500;
  text-transform: uppercase;
}

.nav-section nav a {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  margin-bottom: 2px;
  border-radius: 4px;
  font-size: 13px;
  color: var(--muted);
  text-decoration: none;
  position: relative;
  transition: background 0.3s, color 0.3s, padding-left 0.3s var(--spring);
}

.nav-section nav a::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  width: 0;
  height: 16px;
  transform: translateY(-50%);
  background: var(--accent);
  border-radius: 0 2px 2px 0;
  transition: width 0.3s var(--spring);
}

.nav-section nav a:hover {
  color: var(--ink);
  background: rgba(45, 42, 38, 0.04);
}

.nav-section nav a.active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 500;
  padding-left: 18px;
}

.nav-section nav a.active::before {
  width: 3px;
}

.nav-icon-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.nav-count {
  font-size: 11px;
  color: var(--muted);
  opacity: 0.6;
}

.nav-section nav a.active .nav-count {
  color: var(--accent);
  opacity: 0.8;
}
</style>
