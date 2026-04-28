<template>
  <a-config-provider :locale="zhCN" :theme="takramTheme">
    <a-layout class="app-layout">
      <AppHeader
        :current-view="currentView"
        :loading="loading"
        :last-update="lastUpdate"
        :trash-count="trashCount"
        :search-text="search"
        @view-change="handleViewChange"
        @search="handleSearch"
        @scan="scan"
        @about="aboutOpen = true"
      />

      <a-layout-content class="app-content">
        <div class="content-container">
          <!-- 统计栏 -->
          <StatsBar v-if="stats.total > 0 && currentView === 'skills'" :stats="stats" :projects="projects" />

          <!-- 错误提示 -->
          <a-alert
            v-if="error"
            :message="`扫描失败：${error}`"
            type="error"
            show-icon
            closable
            style="margin-bottom: 16px"
          >
            <template #description>
              <div>
                <p>排查步骤：</p>
                <ol>
                  <li>访问 <a href="/api/debug" target="_blank">/api/debug</a> 查看服务端状态</li>
                  <li>打开浏览器 DevTools Console 看是否有网络错误</li>
                  <li>检查终端日志是否有 Node 错误</li>
                </ol>
                <a-button size="small" type="primary" @click="scan">重试扫描</a-button>
              </div>
            </template>
          </a-alert>

          <!-- 同步视图 -->
          <SyncView v-if="currentView === 'sync'" />

          <!-- 本地扫描视图 -->
          <LocalScanView v-else-if="currentView === 'local-scan'" @paths-changed="scan" />

          <!-- 回收站视图 -->
          <TrashView
            v-else-if="currentView === 'trash'"
            @count-change="(c: number) => trashCount = c"
            @restored="scan"
          />

          <!-- Skills 列表视图 -->
          <template v-else>
            <div class="skills-layout" :class="{ 'no-sidebar': !sidebarOpen }">
              <!-- 侧边栏 -->
              <AppSidebar
                v-if="sidebarOpen"
                :stats="stats"
                :projects="projects"
                :scope-filter="scopeFilter"
                :source-filter="sourceFilter"
                :agent-filter="agentFilter"
                :category-filter="categoryFilter"
                :project-filter="projectFilter"
                @scope-change="handleScopeChange"
                @source-change="handleSourceChange"
                @agent-change="handleAgentChange"
                @category-change="handleCategoryChange"
                @project-change="handleProjectChange"
              />

              <!-- 主内容区 -->
              <div class="skills-main">
                <!-- 工具栏 -->
                <div class="toolbar">
                  <div class="toolbar-left">
                    <a-button size="small" @click="sidebarOpen = !sidebarOpen">
                      <template #icon>
                        <IconFont :name="sidebarOpen ? 'menu-fold' : 'menu-unfold'" :size="14" />
                      </template>
                    </a-button>
                    <span class="skill-count">
                      共 <strong>{{ skills.length }}</strong> 个 Skill
                    </span>
                  </div>

                  <div class="toolbar-right">
                    <a-button
                      size="small"
                      :type="selectMode ? 'primary' : 'default'"
                      @click="toggleSelectMode"
                    >
                      <template #icon>
                        <IconFont name="check" :size="14" />
                      </template>
                      {{ selectMode ? '完成' : '批量选择' }}
                    </a-button>
                    <a-segmented
                      v-model:value="groupBy"
                      :options="groupOptions"
                      size="small"
                    />
                  </div>
                </div>

                <!-- 批量操作栏 -->
                <a-alert
                  v-if="selectMode"
                  type="info"
                  class="batch-bar"
                >
                  <template #message>
                    <div class="batch-bar-content">
                      <span>已选 <strong>{{ selectedIds.size }}</strong> / {{ skills.length }} 个</span>
                      <a-space>
                        <a-button size="small" @click="selectAll">全选当前</a-button>
                        <a-button v-if="selectedIds.size > 0" size="small" @click="clearSelection">取消选择</a-button>
                        <a-popconfirm
                          :title="`确定删除 ${selectedIds.size} 个 Skill？`"
                          description="将移到回收站，7 天内可恢复。"
                          ok-text="删除"
                          cancel-text="取消"
                          ok-type="danger"
                          :disabled="selectedIds.size === 0"
                          @confirm="performBulkDelete"
                        >
                          <a-button size="small" danger :disabled="selectedIds.size === 0" :loading="bulkDeleting">
                            删除所选 ({{ selectedIds.size }})
                          </a-button>
                        </a-popconfirm>
                      </a-space>
                    </div>
                  </template>
                </a-alert>

                <!-- 加载中 -->
                <div v-if="loading && skills.length === 0" class="loading-state">
                  <a-spin size="large" tip="正在扫描 Skills..." />
                </div>

                <!-- 空状态 -->
                <a-empty
                  v-else-if="skills.length === 0 && stats.total === 0"
                  description="暂无 Skills"
                >
                  <template #image>
                    <IconFont name="search" :size="48" color="muted" />
                  </template>
                  <a-button type="primary" @click="scan">一键扫描</a-button>
                </a-empty>

                <!-- Skill 网格 -->
                <SkillGrid
                  v-else
                  :skills="skills"
                  :group-by="groupBy"
                  :select-mode="selectMode"
                  :selected-ids="selectedIds"
                  @skill-click="selectedSkill = $event"
                  @select-toggle="handleSelectToggle"
                />
              </div>
            </div>
          </template>
        </div>
      </a-layout-content>

      <AppFooter />

      <!-- Skill 详情抽屉 -->
      <SkillDetail
        :skill="selectedSkill"
        :projects="projects"
        :stats="stats"
        @close="selectedSkill = null"
        @toggle="handleToggle"
        @save-content="handleSaveContent"
        @copy="handleCopy"
        @move="handleMove"
        @delete="handleDelete"
      />

      <!-- 关于弹窗 -->
      <a-modal v-model:open="aboutOpen" title="关于 Skill Hub V2" :footer="null" :width="400">
        <div class="about-content">
          <div class="about-logo">技</div>
          <h3>Skill Hub V2</h3>
          <p>技可进乎道，艺可通乎神</p>
          <p>Claude Skill 可视化管理系统</p>
          <a-divider />
          <a-descriptions :column="1" size="small">
            <a-descriptions-item label="Skill 总数">{{ stats.total }}</a-descriptions-item>
            <a-descriptions-item label="全局">{{ stats.global }}</a-descriptions-item>
            <a-descriptions-item label="项目级">{{ stats.project }}</a-descriptions-item>
          </a-descriptions>
        </div>
      </a-modal>
    </a-layout>
  </a-config-provider>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import { message, theme } from 'ant-design-vue'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import IconFont from './components/common/IconFont.vue'

const takramTheme = {
  token: {
    colorPrimary: '#9B2C2C',
    colorBgContainer: '#FFFDF9',
    colorBgLayout: '#F5F0EB',
    colorBgElevated: '#FFFDF9',
    colorBorder: 'rgba(45, 42, 38, 0.08)',
    colorBorderSecondary: 'rgba(45, 42, 38, 0.06)',
    colorText: '#2D2A26',
    colorTextSecondary: '#8A8580',
    colorTextTertiary: '#8A8580',
    fontFamily: '"Noto Sans SC", system-ui, -apple-system, sans-serif',
    borderRadius: 6,
    boxShadow: '0 2px 14px rgba(45, 42, 38, 0.06)',
  },
}

import AppHeader from './components/layout/AppHeader.vue'
import AppSidebar from './components/layout/AppSidebar.vue'
import AppFooter from './components/layout/AppFooter.vue'
import StatsBar from './components/common/StatsBar.vue'
import SkillGrid from './components/skill/SkillGrid.vue'
import SkillDetail from './components/skill/SkillDetail.vue'
import TrashView from './components/trash/TrashView.vue'
import SyncView from './components/sync/SyncView.vue'
import LocalScanView from './components/scan/LocalScanView.vue'

import { useSkills } from './composables/useSkills'
import { useWebSocket } from './composables/useWebSocket'
import type { Skill, ViewType, GroupBy } from './types'

const {
  allSkills, skills, stats, projects, conflicts,
  categories, loading, error, scan, filterSkills,
} = useSkills()

const currentView = ref<ViewType>('skills')
const scopeFilter = ref('all')
const sourceFilter = ref('all')
const agentFilter = ref('all')
const categoryFilter = ref('all')
const projectFilter = ref('all')
const search = ref('')
const groupBy = ref<GroupBy>('scope')
const selectedSkill = ref<Skill | null>(null)
const lastUpdate = ref<string | null>(null)
const trashCount = ref(0)
const selectMode = ref(false)
const selectedIds = ref(new Set<string>())
const bulkDeleting = ref(false)
const aboutOpen = ref(false)
const sidebarOpen = ref(true)

const groupOptions = [
  { label: '按层级', value: 'scope' },
  { label: '按分类', value: 'category' },
  { label: '按来源', value: 'source' },
  { label: '平铺', value: 'none' },
]

onMounted(() => {
  scan()
  refreshTrashCount()
})

useWebSocket((data: any) => {
  if (data.type === 'change') {
    lastUpdate.value = new Date().toLocaleTimeString('zh-CN')
    scan()
  }
})

watch(currentView, async (newView, oldView) => {
  if (newView === 'skills' && oldView !== 'skills') {
    await nextTick()
    await scan()
    applyFilters()
  }
})

const applyFilters = (overrides?: Record<string, string | boolean>) => {
  filterSkills({
    scope: (overrides?.scope as string) ?? scopeFilter.value,
    source: (overrides?.source as string) ?? sourceFilter.value,
    agent: (overrides?.agent as string) ?? agentFilter.value,
    category: (overrides?.category as string) ?? categoryFilter.value,
    project: (overrides?.project as string) ?? projectFilter.value,
    search: (overrides?.search as string) ?? search.value,
  })
}

const handleViewChange = (v: string) => { currentView.value = v as ViewType }
const handleSearch = (q: string) => { search.value = q; applyFilters({ search: q }) }
const handleScopeChange = (v: string) => { scopeFilter.value = v; projectFilter.value = 'all'; applyFilters({ scope: v, project: 'all' }) }
const handleSourceChange = (v: string) => { sourceFilter.value = v; applyFilters({ source: v }) }
const handleAgentChange = (v: string) => { agentFilter.value = v; applyFilters({ agent: v }) }
const handleCategoryChange = (v: string) => { categoryFilter.value = v; applyFilters({ category: v }) }
const handleProjectChange = (v: string) => { projectFilter.value = v; applyFilters({ project: v }) }

const refreshTrashCount = async () => {
  try {
    const res = await fetch('/api/trash')
    const data = await res.json()
    if (data.ok) trashCount.value = (data.items || []).length
  } catch {}
}

const toggleSelectMode = () => {
  selectMode.value = !selectMode.value
  if (!selectMode.value) selectedIds.value = new Set()
}

const handleSelectToggle = (skill: Skill) => {
  const next = new Set(selectedIds.value)
  if (next.has(skill.id)) next.delete(skill.id)
  else next.add(skill.id)
  selectedIds.value = next
}

const selectAll = () => {
  selectedIds.value = new Set(skills.value.map((s) => s.id))
}

const clearSelection = () => {
  selectedIds.value = new Set()
}

const performBulkDelete = async () => {
  bulkDeleting.value = true
  try {
    const items = Array.from(selectedIds.value)
      .map((id) => allSkills.value.find((s) => s.id === id))
      .filter((s): s is Skill => !!s)
      .map((s) => ({ id: s.id, path: s.path, skillName: s.name }))

    const res = await fetch('/api/skills/batch/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    })
    const data = await res.json()
    if (data.failCount === 0) {
      message.success(`已删除 ${data.okCount} 个 Skill，可在回收站恢复`)
    } else {
      message.warning(`成功 ${data.okCount}，失败 ${data.failCount}`)
    }
    selectedIds.value = new Set()
    selectMode.value = false
    await scan()
    await refreshTrashCount()
  } catch (e: any) {
    message.error(e?.message || '批量删除失败')
  } finally {
    bulkDeleting.value = false
  }
}

const handleToggle = async (skill: Skill, enabled: boolean) => {
  await fetch(`/api/skills/${skill.id}/toggle`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled, skillName: skill.name }),
  })
  await scan()
  applyFilters()
}

const handleSaveContent = async (skill: Skill, content: string) => {
  await fetch(`/api/skills/${skill.id}/content`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ realPath: skill.realPath, content }),
  })
  await scan()
  applyFilters()
}

const handleCopy = async (skill: Skill, agent: string, targetScope: string, projectPath?: string) => {
  const res = await fetch('/api/skills/copy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourcePath: skill.path, agent, targetScope, projectPath, skillName: skill.name }),
  })
  const data = await res.json()
  if (!data.ok) { message.error(data.error || '复制失败'); return }
  message.success('复制成功')
  await scan()
  applyFilters()
}

const handleMove = async (skill: Skill, agent: string, targetScope: string, projectPath?: string) => {
  const res = await fetch('/api/skills/move', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourcePath: skill.path, agent, targetScope, projectPath, skillName: skill.name }),
  })
  const data = await res.json()
  if (!data.ok) { message.error(data.error || '移动失败'); return }
  message.success('移动成功')
  selectedSkill.value = null
  await scan()
  applyFilters()
}

const handleDelete = async (skill: Skill) => {
  const res = await fetch(`/api/skills/${skill.id}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: skill.path, skillName: skill.name }),
  })
  const data = await res.json()
  if (!data.ok) { message.error(data.error || '删除失败'); return }
  message.success('已移到回收站')
  selectedSkill.value = null
  await scan()
  await refreshTrashCount()
  applyFilters()
}

// ESC 快捷键
window.addEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    if (selectedSkill.value) selectedSkill.value = null
    else if (selectMode.value) { selectMode.value = false; selectedIds.value = new Set() }
  }
})
</script>

<style>
body {
  margin: 0;
  font-family: var(--font-sans);
  font-size: 14px;
  color: var(--ink);
  line-height: 1.55;
}

.app-layout {
  min-height: 100vh;
  background-color: var(--bg);
  background-image:
    var(--paper),
    repeating-radial-gradient(circle at 28% 42%, rgba(245, 240, 235, 0.9) 0 1px, transparent 1px 68px),
    repeating-radial-gradient(circle at 72% 58%, rgba(237, 228, 218, 0.35) 0 2px, transparent 2px 96px);
}

.app-content {
  padding: 0;
  background: transparent;
}

.content-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px 28px 48px;
}

.skills-layout {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr);
  gap: 32px;
  align-items: start;
}

.skills-layout.no-sidebar {
  grid-template-columns: minmax(0, 1fr);
}

.skills-main {
  min-width: 0;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.skill-count {
  font-size: 13px;
  color: var(--muted);
}

.skill-count strong {
  color: var(--ink);
}

.batch-bar {
  margin-bottom: 16px;
}

.batch-bar-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.loading-state {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 300px;
}

.about-content {
  text-align: center;
}

.about-logo {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: 2px solid var(--accent);
  background: radial-gradient(circle at 35% 30%, #FFFDF9 0%, #F5EDE8 100%);
  display: grid;
  place-items: center;
  font-family: var(--font-serif);
  font-weight: 700;
  font-size: 26px;
  color: var(--accent);
  margin: 0 auto 12px;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.7), 0 1px 3px rgba(155,44,44,.12);
}

.about-content h3 {
  margin: 0 0 8px;
  font-size: 18px;
  font-family: var(--font-serif);
  color: var(--ink);
}

.about-content p {
  color: var(--muted);
  margin: 0 0 4px;
  font-size: 13px;
}

/* ─── Ant Tag 全局风格统一 ─── */
.ant-tag {
  border-radius: 999px !important;
  border-color: rgba(45, 42, 38, 0.06) !important;
  font-size: 11px !important;
  padding: 2px 10px !important;
  line-height: 1.6 !important;
}

.ant-tag-default,
.ant-tag:not([class*="ant-tag-"]) {
  background: rgba(237, 228, 218, 0.55) !important;
  color: #6B6560 !important;
  border-color: rgba(45, 42, 38, 0.06) !important;
}

.ant-tag-blue {
  background: rgba(45, 55, 72, 0.08) !important;
  color: var(--indigo) !important;
  border-color: rgba(45, 55, 72, 0.12) !important;
}

.ant-tag-orange {
  background: rgba(192, 86, 33, 0.08) !important;
  color: #9c4221 !important;
  border-color: rgba(192, 86, 33, 0.12) !important;
}

.ant-tag-green {
  background: rgba(56, 161, 105, 0.08) !important;
  color: #276749 !important;
  border-color: rgba(56, 161, 105, 0.12) !important;
}

.ant-tag-purple {
  background: rgba(128, 90, 213, 0.08) !important;
  color: #553c9a !important;
  border-color: rgba(128, 90, 213, 0.12) !important;
}

.ant-tag-magenta {
  background: rgba(155, 44, 44, 0.09) !important;
  color: #7A2B2B !important;
  border-color: rgba(155, 44, 44, 0.12) !important;
}

.ant-tag-cyan {
  background: rgba(0, 128, 128, 0.08) !important;
  color: #285e61 !important;
  border-color: rgba(0, 128, 128, 0.12) !important;
}

.ant-tag-red,
.ant-tag-error {
  background: rgba(197, 48, 48, 0.09) !important;
  color: #c53030 !important;
  border-color: rgba(197, 48, 48, 0.12) !important;
}

.ant-tag-volcano {
  background: rgba(192, 86, 33, 0.08) !important;
  color: #9c4221 !important;
  border-color: rgba(192, 86, 33, 0.12) !important;
}

.ant-tag-geekblue {
  background: rgba(49, 87, 181, 0.08) !important;
  color: #2a4365 !important;
  border-color: rgba(49, 87, 181, 0.12) !important;
}

.ant-tag-gold {
  background: rgba(214, 158, 46, 0.08) !important;
  color: #975a16 !important;
  border-color: rgba(214, 158, 46, 0.12) !important;
}

.ant-tag-lime {
  background: rgba(72, 187, 120, 0.08) !important;
  color: #276749 !important;
  border-color: rgba(72, 187, 120, 0.12) !important;
}

/* ─── Ant Drawer 风格适配 ─── */
.ant-drawer-header {
  font-family: var(--font-serif) !important;
}

.ant-drawer-title {
  font-family: var(--font-serif) !important;
  letter-spacing: 0.02em !important;
}

/* ─── Ant Modal 风格适配 ─── */
.ant-modal-title {
  font-family: var(--font-serif) !important;
  letter-spacing: 0.04em !important;
}

/* ─── Ant Segmented 风格适配 ─── */
.ant-segmented {
  background: rgba(45, 42, 38, 0.04) !important;
  border-radius: 999px !important;
}

.ant-segmented-item {
  border-radius: 999px !important;
}

.ant-segmented-item-selected {
  border-radius: 999px !important;
}

@media (max-width: 720px) {
  .skills-layout {
    grid-template-columns: 1fr;
  }
}
</style>
