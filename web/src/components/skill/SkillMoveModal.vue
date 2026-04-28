<template>
  <a-modal
    :open="open"
    :footer="null"
    :width="640"
    @cancel="handleClose"
    class="skill-move-modal"
  >
    <div class="modal-content">
      <h3 class="modal-title">{{ skill?.name }}</h3>

      <!-- 操作类型切换 -->
      <div class="action-toggle">
        <button
          :class="['toggle-btn', { active: actionType === 'copy' }]"
          @click="actionType = 'copy'"
        >
          <IconFont name="copy" :size="16" />
          复制
        </button>
        <button
          :class="['toggle-btn', { active: actionType === 'move' }]"
          @click="actionType = 'move'"
        >
          <IconFont name="swap" :size="16" />
          移动
        </button>
        <div class="toggle-indicator" :style="{ transform: `translateX(${actionType === 'copy' ? '0' : '100%'})` }"></div>
      </div>

      <!-- 目标选择 -->
      <div class="targets-section">
        <a-spin :spinning="agentsLoading" size="small">
          <!-- Agent 全局目录 -->
          <div v-if="globalTargets.length > 0" class="target-group">
            <div class="group-label">Agent 全局目录</div>
            <div class="targets-grid-compact">
              <div
                v-for="agent in globalTargets"
                :key="'global:' + agent.id"
                :class="['target-chip', { selected: selectedKey === 'global:' + agent.id }]"
                @click="selectTarget('global', agent.id)"
              >
                <div class="chip-icon" :style="{ background: agent.color + '14' }">
                  <IconFont :name="agent.icon" :size="18" :color="agent.color" />
                </div>
                <div class="chip-body">
                  <div class="chip-name">{{ agent.name }}</div>
                  <div class="chip-meta">~/{{ agent.globalPath }} · {{ agentSkillCount(agent.id) }} 个</div>
                </div>
              </div>
            </div>
          </div>

          <!-- 项目级目录 -->
          <div v-if="projectTargets.length > 0" class="target-group">
            <div class="group-label">项目级目录</div>
            <div class="targets-grid-compact">
              <div
                v-for="pt in projectTargets"
                :key="'project:' + pt.key"
                :class="['target-chip', { selected: selectedKey === 'project:' + pt.key }]"
                @click="selectTarget('project', pt.agentId, pt.projectPath)"
              >
                <div class="chip-icon" :style="{ background: pt.color + '14' }">
                  <IconFont :name="pt.icon" :size="18" :color="pt.color" />
                </div>
                <div class="chip-body">
                  <div class="chip-name">{{ pt.projectName }} <span class="agent-badge">{{ pt.agentName }}</span></div>
                  <div class="chip-meta">{{ pt.displayPath }}</div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="!agentsLoading && globalTargets.length === 0 && projectTargets.length === 0" class="empty-hint">
            未检测到可用的 Agent 目录
          </div>
        </a-spin>
      </div>

      <!-- 确认按钮 -->
      <div v-if="selectedKey" class="confirm-section">
        <a-button type="primary" size="large" block @click="handleConfirm" :loading="loading">
          {{ actionType === 'copy' ? '确认复制' : '确认移动' }}
        </a-button>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import IconFont from '../common/IconFont.vue'
import type { Skill, Project, Stats } from '../../types'
import { getAgentMeta } from '../../utils/agents'

interface AgentApiInfo {
  id: string
  name: string
  icon: string
  globalPaths: string[]
  projectPaths: string[]
}

const props = defineProps<{
  open: boolean
  skill: Skill | null
  projects: Project[]
  stats: Stats
}>()

const emit = defineEmits<{
  close: []
  confirm: [action: 'copy' | 'move', agent: string, targetScope: string, projectPath?: string]
}>()

const actionType = ref<'copy' | 'move'>('copy')
const selectedKey = ref<string | null>(null)
const loading = ref(false)
const agentsLoading = ref(false)
const agentRegistry = ref<AgentApiInfo[]>([])

async function fetchAgents() {
  if (agentRegistry.value.length > 0) return
  agentsLoading.value = true
  try {
    const res = await fetch('/api/agents')
    agentRegistry.value = await res.json()
  } catch {
    agentRegistry.value = []
  } finally {
    agentsLoading.value = false
  }
}

interface GlobalTarget {
  id: string
  name: string
  icon: string
  color: string
  globalPath: string
}

interface ProjectTargetItem {
  key: string
  agentId: string
  agentName: string
  icon: string
  color: string
  projectName: string
  projectPath: string
  displayPath: string
  skillCount: number
}

const globalTargets = computed<GlobalTarget[]>(() => {
  const byAgent = props.stats.byAgent || {}
  const result: GlobalTarget[] = []
  const seen = new Set<string>()
  const knownAgentIds = new Set(Object.keys(byAgent).filter((id) => (byAgent[id] || 0) > 0))

  for (const agent of agentRegistry.value) {
    if (agent.globalPaths.length === 0) continue
    if (agent.id === 'unknown') continue
    if (seen.has(agent.id)) continue
    if (!knownAgentIds.has(agent.id)) continue

    seen.add(agent.id)
    const meta = getAgentMeta(agent.id)
    result.push({
      id: agent.id,
      name: meta.name,
      icon: meta.icon,
      color: meta.color,
      globalPath: agent.globalPaths[0],
    })
  }

  return result
})

const projectTargets = computed<ProjectTargetItem[]>(() => {
  const result: ProjectTargetItem[] = []

  for (const proj of props.projects) {
    const agentsWithProjectPaths = agentRegistry.value.filter((a) => a.projectPaths.length > 0)
    const seen = new Set<string>()

    for (const agent of agentsWithProjectPaths) {
      if (seen.has(agent.id)) continue
      if (agent.id === 'unknown') continue
      seen.add(agent.id)

      const meta = getAgentMeta(agent.id)
      const relPath = agent.projectPaths[0]
      result.push({
        key: `${proj.path}:${agent.id}`,
        agentId: agent.id,
        agentName: meta.name,
        icon: meta.icon,
        color: meta.color,
        projectName: proj.name,
        projectPath: proj.path,
        displayPath: `${proj.path}/${relPath}`,
        skillCount: proj.skillCount,
      })
    }
  }

  return result
})

const agentSkillCount = (agentId: string): number => {
  return props.stats.byAgent?.[agentId] || 0
}

watch(() => props.open, (newVal) => {
  if (newVal) {
    actionType.value = 'copy'
    selectedKey.value = null
    fetchAgents()
  }
})

const selectTarget = (scope: 'global' | 'project', agentId: string, projectPath?: string) => {
  if (scope === 'global') {
    selectedKey.value = `global:${agentId}`
  } else {
    selectedKey.value = `project:${projectPath}:${agentId}`
  }
}

const handleClose = () => {
  emit('close')
}

const handleConfirm = () => {
  if (!selectedKey.value) return

  const parts = selectedKey.value.split(':')
  const scope = parts[0] as 'global' | 'project'

  if (scope === 'global') {
    const agentId = parts.slice(1).join(':')
    emit('confirm', actionType.value, agentId, 'global')
  } else {
    const agentId = parts[parts.length - 1]
    const projectPath = parts.slice(1, -1).join(':')
    emit('confirm', actionType.value, agentId, 'project', projectPath)
  }
}
</script>

<style scoped>
.modal-content {
  padding: 8px 0;
}

.modal-title {
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 600;
  color: var(--ink);
  margin: 0 0 24px;
  letter-spacing: 0.02em;
}

.action-toggle {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0;
  background: rgba(45, 42, 38, 0.04);
  border-radius: 999px;
  padding: 4px;
  margin-bottom: 24px;
}

.toggle-btn {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 20px;
  border: none;
  background: transparent;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 500;
  color: var(--muted);
  cursor: pointer;
  transition: color 0.3s;
}

.toggle-btn.active {
  color: var(--ink);
}

.toggle-indicator {
  position: absolute;
  top: 4px;
  left: 4px;
  width: calc(50% - 4px);
  height: calc(100% - 8px);
  background: var(--card);
  background-image: var(--paper);
  border-radius: 999px;
  box-shadow: 0 2px 8px rgba(45, 42, 38, 0.08);
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.targets-section {
  margin-bottom: 20px;
  max-height: 380px;
  overflow-y: auto;
}

.target-group {
  margin-bottom: 16px;
}

.group-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 8px;
  padding-left: 2px;
}

.targets-grid-compact {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.target-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: var(--card);
  background-image: var(--paper);
  border: 2px solid rgba(45, 42, 38, 0.06);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  min-width: 0;
}

.target-chip:hover {
  border-color: rgba(155, 44, 44, 0.2);
  box-shadow: 0 2px 8px rgba(45, 42, 38, 0.06);
}

.target-chip.selected {
  border-color: var(--accent);
  background: var(--accent-soft);
  box-shadow: 0 2px 12px rgba(155, 44, 44, 0.1);
}

.target-chip:active {
  transform: scale(0.98);
}

.chip-icon {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 8px;
}

.target-chip.selected .chip-icon {
  background: rgba(155, 44, 44, 0.08) !important;
}

.chip-body {
  flex: 1;
  min-width: 0;
}

.chip-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: flex;
  align-items: center;
  gap: 4px;
}

.agent-badge {
  font-size: 10px;
  font-weight: 500;
  color: var(--muted);
  background: rgba(45, 42, 38, 0.05);
  padding: 0 4px;
  border-radius: 3px;
  flex-shrink: 0;
}

.chip-meta {
  font-size: 11px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: 'SF Mono', 'Monaco', 'Menlo', 'Consolas', monospace;
  letter-spacing: -0.02em;
  margin-top: 1px;
}

.empty-hint {
  text-align: center;
  color: var(--muted);
  font-size: 13px;
  padding: 32px 0;
}

.confirm-section {
  animation: slideUp 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.targets-section::-webkit-scrollbar {
  width: 6px;
}

.targets-section::-webkit-scrollbar-track {
  background: rgba(45, 42, 38, 0.04);
  border-radius: 3px;
}

.targets-section::-webkit-scrollbar-thumb {
  background: rgba(45, 42, 38, 0.15);
  border-radius: 3px;
}

.targets-section::-webkit-scrollbar-thumb:hover {
  background: rgba(45, 42, 38, 0.25);
}
</style>
