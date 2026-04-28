<template>
  <div class="local-scan-view">
    <div class="scan-header">
      <h2>本地扫描配置</h2>
      <div class="header-line"></div>
      <button class="takram-btn primary" @click="refreshAll" :disabled="checking">
        {{ checking ? '检测中…' : '刷新扫描' }}
      </button>
    </div>

    <div class="scan-tip">
      <IconFont name="folder-scan" :size="20" class="tip-icon-svg" />
      <p>配置本地 SKILL.md 文件的扫描目录。系统会递归扫描每个目录，查找含有 SKILL.md 的子文件夹。</p>
    </div>

    <!-- 实际扫描结果（来自主扫描引擎） -->
    <div v-if="scanResult" class="scan-section">
      <div class="section-title">扫描结果概览</div>
      <div class="status-cards">
        <div class="status-card">
          <div class="status-num">{{ scanResult.totalSkills }}</div>
          <div class="status-label">总 Skills</div>
        </div>
        <div class="status-card">
          <div class="status-num">{{ scanResult.globalSkills }}</div>
          <div class="status-label">全局</div>
        </div>
        <div class="status-card">
          <div class="status-num">{{ scanResult.projectSkills }}</div>
          <div class="status-label">项目级</div>
        </div>
        <div class="status-card">
          <div class="status-num">{{ scanResult.foundPaths }} / {{ scanResult.totalScannedPaths }}</div>
          <div class="status-label">有效路径 / 总扫描</div>
        </div>
      </div>

      <!-- 按 Agent 统计 -->
      <div v-if="agentEntries.length > 0" class="result-group">
        <div class="result-group-title">按 Agent 分布</div>
        <div class="result-bar-list">
          <div v-for="[agent, count] in agentEntries" :key="agent" class="result-bar-item">
            <span class="bar-label">{{ agent }}</span>
            <div class="bar-track">
              <div class="bar-fill" :style="{ width: Math.min(count / maxAgentCount * 100, 100) + '%' }"></div>
            </div>
            <span class="bar-count">{{ count }}</span>
          </div>
        </div>
      </div>

      <!-- 有 Skill 的扫描路径 -->
      <div class="result-group">
        <div class="result-group-title">
          发现 Skills 的路径
          <button class="toggle-details" @click="showFoundPaths = !showFoundPaths">
            {{ showFoundPaths ? '收起' : '展开' }}
          </button>
        </div>
        <div v-if="showFoundPaths" class="found-paths-list">
          <template v-for="(locations, group) in scanResult.scannedLocations" :key="group">
            <div v-for="loc in locations" :key="loc.path" class="path-item">
              <IconFont name="folder" :size="14" class="path-icon" />
              <div class="path-info">
                <div class="path-label">{{ loc.label }}</div>
                <div class="path-value">{{ loc.path }}</div>
              </div>
              <div class="path-status">
                <IconFont
                  :name="loc.count > 0 ? 'success' : 'error'"
                  :size="14"
                  :color="loc.count > 0 ? '#38a169' : '#8A8580'"
                />
                <span v-if="loc.count > 0" class="count-badge">{{ loc.count }}</span>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- 默认路径开关 -->
    <div class="scan-section">
      <div class="section-title">默认扫描路径</div>
      <div class="section-body">
        <div class="default-toggle">
          <a-switch
            :checked="config.enableDefaultPaths"
            @change="toggleDefaultPaths"
          />
          <span class="toggle-text">
            启用默认路径（包含 40+ 个 Agent 的全局 skills 目录）
          </span>
        </div>

        <div v-if="showDefaultPaths" class="default-paths-list">
          <div
            v-for="dp in defaultPaths"
            :key="dp.path"
            class="path-item default"
          >
            <IconFont name="folder" :size="14" class="path-icon" />
            <div class="path-info">
              <div class="path-label">{{ dp.label }}</div>
              <div class="path-value">{{ dp.path }}</div>
            </div>
            <div v-if="getPathStatus(dp.path)" class="path-status">
              <IconFont
                :name="getPathStatus(dp.path)!.exists ? 'success' : 'error'"
                :size="14"
                :color="getPathStatus(dp.path)!.exists ? '#38a169' : '#c53030'"
              />
              <span v-if="getPathStatus(dp.path)!.skillCount > 0" class="count-badge">
                {{ getPathStatus(dp.path)!.skillCount }}
              </span>
            </div>
          </div>
        </div>

        <button class="toggle-details" @click="showDefaultPaths = !showDefaultPaths">
          <IconFont :name="showDefaultPaths ? 'menu-fold' : 'menu-unfold'" :size="12" />
          {{ showDefaultPaths ? '收起默认路径' : '展开查看默认路径' }}
        </button>
      </div>
    </div>

    <!-- 自定义路径 -->
    <div class="scan-section">
      <div class="section-title">自定义扫描路径</div>
      <div class="section-body">
        <div class="add-path-form">
          <input
            v-model="newPath"
            class="path-input"
            type="text"
            placeholder="输入路径，如 ~/.cursor/skills 或 C:\Users\xxx\.claude\skills"
            @keyup.enter="addPath"
          />
          <button class="takram-btn primary" @click="addPath" :disabled="!newPath.trim()">
            <IconFont name="plus" :size="14" />
            添加
          </button>
        </div>

        <div v-if="config.customPaths.length === 0" class="empty-paths">
          <IconFont name="folder-scan" :size="32" color="muted" />
          <div>暂无自定义路径，添加你需要扫描的目录</div>
        </div>

        <div v-else class="custom-paths-list">
          <div
            v-for="cp in config.customPaths"
            :key="cp"
            class="path-item custom"
          >
            <IconFont name="folder" :size="14" class="path-icon" />
            <div class="path-info">
              <div class="path-value">{{ cp }}</div>
            </div>
            <div v-if="getPathStatus(cp)" class="path-status">
              <IconFont
                :name="getPathStatus(cp)!.exists ? 'success' : 'error'"
                :size="14"
                :color="getPathStatus(cp)!.exists ? '#38a169' : '#c53030'"
              />
              <span v-if="getPathStatus(cp)!.skillCount > 0" class="count-badge">
                {{ getPathStatus(cp)!.skillCount }}
              </span>
            </div>
            <button class="remove-btn" @click="removePath(cp)">
              <IconFont name="error" :size="14" color="danger" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import IconFont from '../common/IconFont.vue'

interface PathStatus {
  path: string
  exists: boolean
  skillCount: number
  label?: string
}

interface ScanResultData {
  totalSkills: number
  globalSkills: number
  projectSkills: number
  byAgent: Record<string, number>
  bySource: Record<string, number>
  durationMs: number
  scannedLocations: Record<string, { path: string; label: string; count: number; exists: boolean }[]>
  totalScannedPaths: number
  foundPaths: number
}

const config = ref<{ customPaths: string[]; enableDefaultPaths: boolean }>({
  customPaths: [],
  enableDefaultPaths: true,
})
const defaultPaths = ref<{ path: string; label: string; agent: string }[]>([])
const showDefaultPaths = ref(false)
const showFoundPaths = ref(true)
const status = ref<{ totalPaths: number; existingPaths: number; totalSkills: number; details: PathStatus[] } | null>(null)
const scanResult = ref<ScanResultData | null>(null)
const checking = ref(false)
const newPath = ref('')

const emit = defineEmits<{
  pathsChanged: []
}>()

const agentEntries = computed(() => {
  if (!scanResult.value?.byAgent) return []
  return Object.entries(scanResult.value.byAgent)
    .sort((a, b) => b[1] - a[1])
})

const maxAgentCount = computed(() => {
  if (agentEntries.value.length === 0) return 1
  return agentEntries.value[0]?.[1] || 1
})

const loadConfig = async () => {
  try {
    const res = await fetch('/api/local-scan/config')
    const data = await res.json()
    if (data.ok) config.value = data.config
  } catch {}
}

const loadDefaultPaths = async () => {
  try {
    const res = await fetch('/api/local-scan/default-paths')
    const data = await res.json()
    if (data.ok) defaultPaths.value = data.paths
  } catch {}
}

const checkStatus = async () => {
  try {
    const res = await fetch('/api/local-scan/status')
    const data = await res.json()
    if (data.ok) status.value = data
  } catch {}
}

const loadScanResult = async () => {
  try {
    const res = await fetch('/api/local-scan/scan-result')
    const data = await res.json()
    if (data.ok) scanResult.value = data
  } catch {}
}

const refreshAll = async () => {
  checking.value = true
  try {
    await fetch('/api/scan')
    await Promise.all([checkStatus(), loadScanResult()])
    emit('pathsChanged')
  } catch {
    message.error('刷新失败')
  } finally {
    checking.value = false
  }
}

const toggleDefaultPaths = async (checked: boolean) => {
  config.value.enableDefaultPaths = checked
  try {
    await fetch('/api/local-scan/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enableDefaultPaths: checked }),
    })
    message.success(checked ? '已启用默认路径' : '已禁用默认路径')
  } catch {
    message.error('保存失败')
  }
}

const addPath = async () => {
  const p = newPath.value.trim()
  if (!p) return
  try {
    const res = await fetch('/api/local-scan/add-path', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: p }),
    })
    const data = await res.json()
    if (data.ok) {
      config.value = data.config
      newPath.value = ''
      message.success('路径已添加')
      await refreshAll()
    } else {
      message.warning(data.error || '添加失败')
    }
  } catch {
    message.error('添加失败')
  }
}

const removePath = async (p: string) => {
  try {
    const res = await fetch('/api/local-scan/remove-path', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: p }),
    })
    const data = await res.json()
    if (data.ok) {
      config.value = data.config
      message.success('路径已移除')
      await refreshAll()
    }
  } catch {
    message.error('移除失败')
  }
}

const getPathStatus = (p: string): PathStatus | undefined => {
  return status.value?.details?.find((d) => d.path === p)
}

onMounted(async () => {
  await Promise.all([loadConfig(), loadDefaultPaths()])
  await Promise.all([checkStatus(), loadScanResult()])
})
</script>

<style scoped>
.local-scan-view {
  max-width: 800px;
}

.scan-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.scan-header h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: 0.06em;
  flex-shrink: 0;
}

.header-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(to right, var(--line), transparent);
}

.scan-tip {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  border-radius: 6px;
  background: var(--accent-soft);
  border: 1px solid var(--accent-mid);
  margin-bottom: 24px;
}

.tip-icon-svg {
  flex-shrink: 0;
  color: var(--accent);
}

.scan-tip p {
  margin: 0;
  font-size: 13px;
  color: var(--ink);
  line-height: 1.6;
}

.status-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.status-card {
  background: var(--card);
  background-image: var(--paper);
  border-radius: 6px;
  padding: 18px 16px;
  border: 1px solid rgba(45, 42, 38, 0.05);
  box-shadow: 0 1px 3px rgba(45, 42, 38, 0.04);
  text-align: center;
}

.status-num {
  font-family: var(--font-serif);
  font-weight: 600;
  font-size: 1.6rem;
  color: var(--ink);
  line-height: 1.2;
}

.status-label {
  font-size: 11px;
  color: var(--muted);
  margin-top: 6px;
  letter-spacing: 0.04em;
}

.result-group {
  margin-bottom: 16px;
}

.result-group-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--ink);
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.result-bar-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.result-bar-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.bar-label {
  font-size: 12px;
  color: var(--muted);
  width: 100px;
  text-align: right;
  flex-shrink: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar-track {
  flex: 1;
  height: 6px;
  background: rgba(45, 42, 38, 0.06);
  border-radius: 3px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 3px;
  transition: width 0.6s var(--smooth);
  min-width: 2px;
}

.bar-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink);
  width: 32px;
  text-align: right;
  flex-shrink: 0;
}

.found-paths-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 300px;
  overflow-y: auto;
}

.scan-section {
  margin-bottom: 24px;
}

.section-title {
  font-family: var(--font-serif);
  font-size: 15px;
  font-weight: 600;
  color: var(--indigo);
  letter-spacing: 0.04em;
  margin-bottom: 14px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--line);
}

.section-body {
  background: var(--card);
  background-image: var(--paper);
  border-radius: 6px;
  padding: 20px;
  border: 1px solid rgba(45, 42, 38, 0.05);
  box-shadow: 0 1px 3px rgba(45, 42, 38, 0.04), 0 8px 28px rgba(45, 42, 38, 0.04);
}

.default-toggle {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.toggle-text {
  font-size: 13px;
  color: var(--ink);
}

.toggle-details {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  color: var(--accent);
  font-size: 12px;
  cursor: pointer;
  padding: 6px 0;
  transition: opacity 0.3s;
}

.toggle-details:hover {
  opacity: 0.7;
}

.default-paths-list,
.custom-paths-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 8px;
  max-height: 400px;
  overflow-y: auto;
}

.path-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 4px;
  transition: background 0.3s;
}

.path-item:hover {
  background: rgba(45, 42, 38, 0.04);
}

.path-icon {
  color: var(--muted);
  flex-shrink: 0;
}

.path-info {
  flex: 1;
  min-width: 0;
}

.path-label {
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 2px;
}

.path-value {
  font-size: 12px;
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.path-status {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.count-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(56, 161, 105, 0.08);
  color: #276749;
}

.remove-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: background 0.3s;
  flex-shrink: 0;
}

.remove-btn:hover {
  background: rgba(197, 48, 48, 0.08);
}

.add-path-form {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}

.path-input {
  flex: 1;
  padding: 9px 14px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--bg);
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  font-size: 12px;
  color: var(--ink);
  outline: none;
  transition: border-color 0.3s, box-shadow 0.3s;
}

.path-input:focus {
  border-color: rgba(155, 44, 44, 0.35);
  box-shadow: 0 0 0 3px rgba(155, 44, 44, 0.08);
}

.path-input::placeholder {
  color: var(--muted);
}

.empty-paths {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 32px 0;
  font-size: 13px;
  color: var(--muted);
}

.takram-btn {
  padding: 8px 18px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 13px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background 0.3s, color 0.3s, transform 0.3s var(--spring), box-shadow 0.3s, border-color 0.3s;
}

.takram-btn:hover:not(:disabled) {
  background: rgba(45, 42, 38, 0.04);
  transform: translateY(-1px);
}

.takram-btn:active:not(:disabled) {
  transform: translateY(0) scale(0.97);
}

.takram-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.takram-btn.primary {
  border-color: var(--accent);
  color: var(--accent);
}

.takram-btn.primary:hover:not(:disabled) {
  background: var(--accent);
  color: #fff;
  box-shadow: 0 4px 12px rgba(155, 44, 44, 0.2);
}

@media (max-width: 640px) {
  .status-cards {
    grid-template-columns: repeat(2, 1fr);
  }
  .add-path-form {
    flex-direction: column;
  }
}
</style>
