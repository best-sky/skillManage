<template>
  <div class="sync-view">
    <div class="sync-header">
      <h2>GitHub 同步</h2>
      <div class="sync-header-line"></div>
    </div>

    <div class="sync-tip">
      <IconFont name="sync" :size="20" class="tip-icon-svg" />
      <p>将你的 Skills 同步到 GitHub 仓库，方便跨设备共享和备份。</p>
    </div>

    <!-- 配置区域 -->
    <div class="sync-section">
      <div class="section-title">同步配置</div>
      <div class="section-body">
        <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
          <a-form-item label="仓库地址">
            <a-input
              v-model:value="config.repoUrl"
              placeholder="https://github.com/owner/repo 或 owner/repo"
            />
          </a-form-item>
          <a-form-item label="Personal Access Token">
            <a-input-password
              v-model:value="config.token"
              placeholder="ghp_..."
              @focus="onTokenFocus"
            />
          </a-form-item>
          <a-form-item :wrapper-col="{ offset: 6 }">
            <div class="btn-group">
              <button class="takram-btn primary" @click="validateConfig" :disabled="validating">
                {{ validating ? '验证中…' : '验证连接' }}
              </button>
              <button class="takram-btn" @click="saveConfig" :disabled="savingConfig">
                {{ savingConfig ? '保存中…' : '保存配置' }}
              </button>
              <a-popconfirm title="确定清除同步配置？" @confirm="deleteConfig">
                <button class="takram-btn danger">清除配置</button>
              </a-popconfirm>
            </div>
          </a-form-item>
        </a-form>

        <div v-if="validateResult" class="validate-result" :class="validateResult.ok ? 'success' : 'error'">
          <IconFont :name="validateResult.ok ? 'success' : 'error'" :size="20" :color="validateResult.ok ? '#38a169' : '#c53030'" />
          <div>
            <div class="result-title">{{ validateResult.ok ? '连接成功' : '连接失败' }}</div>
            <div class="result-sub">{{ validateResult.ok ? `${validateResult.fullName} (${validateResult.defaultBranch})` : validateResult.error }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 操作区域 -->
    <div class="sync-section">
      <div class="section-title">同步操作</div>
      <div class="action-grid">
        <div class="action-card" @click="openUploadPreview">
          <IconFont name="upload" :size="32" class="action-icon-svg" />
          <div class="action-name">上传 Skills</div>
          <div class="action-desc">将本地 Skills 推送到 GitHub</div>
        </div>
        <div class="action-card" @click="openDownloadListing">
          <IconFont name="download" :size="32" class="action-icon-svg" />
          <div class="action-name">下载 Skills</div>
          <div class="action-desc">从 GitHub 拉取 Skills 到本地</div>
        </div>
        <div class="action-card" @click="handleExport">
          <IconFont name="package" :size="32" class="action-icon-svg" />
          <div class="action-name">导出压缩包</div>
          <div class="action-desc">生成 tar 包下载</div>
        </div>
      </div>
    </div>

    <!-- 上传预览面板 -->
    <div v-if="upload.visible" class="sync-section">
      <div class="section-title">上传预览</div>
      <div class="section-body">
        <div v-if="upload.loading" class="panel-loading">
          <a-spin /> 正在生成预览…
        </div>

        <div v-else-if="upload.error" class="panel-error">{{ upload.error }}</div>

        <template v-else-if="upload.preview">
          <div class="preview-summary">
            本机共 <strong>{{ upload.preview.localSkillCount }}</strong> 个 Skill，
            其中 <strong>{{ upload.preview.syncableSkillCount }}</strong> 个可同步，
            <span class="muted">{{ upload.preview.excludedSkillCount }} 个已排除</span>
          </div>

          <div class="stat-grid">
            <div class="stat-card green"><div class="stat-value">{{ upload.preview.totals.skillsAdded }}</div><div class="stat-label">新增</div></div>
            <div class="stat-card amber"><div class="stat-value">{{ upload.preview.totals.skillsUpdated }}</div><div class="stat-label">更新</div></div>
            <div class="stat-card red"><div class="stat-value">{{ upload.preview.totals.skillsDeleted }}</div><div class="stat-label">删除</div></div>
            <div class="stat-card slate"><div class="stat-value">{{ upload.preview.totals.skillsUnchanged }}</div><div class="stat-label">未变</div></div>
          </div>

          <!-- 密钥扫描结果 -->
          <div v-if="upload.preview.scan.totalFindings > 0"
            class="scan-alert"
            :class="upload.preview.scan.danger > 0 ? 'danger' : 'warn'"
          >
            <div class="scan-title">
              {{ upload.preview.scan.danger > 0 ? '⚠ 检测到疑似密钥' : '注意' }}
              ({{ upload.preview.scan.danger }} 个敏感 / {{ upload.preview.scan.warn }} 个警告)
            </div>
            <div class="scan-list">
              <div v-for="(f, i) in upload.preview.scan.findings.slice(0, 20)" :key="i" class="scan-item">
                <span :class="f.severity === 'danger' ? 'text-danger' : 'text-warn'">[{{ f.kind }}]</span>
                <span class="text-muted">{{ f.file }}:{{ f.line }}</span>
                <span class="text-dim">— {{ f.match }}</span>
              </div>
              <div v-if="upload.preview.scan.findings.length > 20" class="text-dim">
                ...还有 {{ upload.preview.scan.findings.length - 20 }} 条
              </div>
            </div>
            <label v-if="upload.preview.scan.danger > 0" class="secret-confirm">
              <input type="checkbox" v-model="upload.allowSecrets" />
              <span>我已确认，这些是误报，继续上传</span>
            </label>
          </div>

          <!-- 变动列表 -->
          <div class="change-list">
            <template v-for="c in upload.preview.skillChanges.filter(x => x.status !== 'unchanged')" :key="c.vaultDir">
              <div class="change-row">
                <span class="status-pill" :class="c.status">{{ statusLabel[c.status] }}</span>
                <span class="change-name">{{ c.vaultDir }}</span>
                <span class="change-files">
                  <span v-if="c.filesAdded > 0" class="text-green">+{{ c.filesAdded }} </span>
                  <span v-if="c.filesUpdated > 0" class="text-amber">~{{ c.filesUpdated }} </span>
                  <span v-if="c.filesDeleted > 0" class="text-red">-{{ c.filesDeleted }}</span>
                </span>
              </div>
            </template>
            <div v-if="!uploadHasChanges" class="change-empty">仓库已是最新</div>
          </div>

          <div class="btn-group" style="margin-top: 12px;">
            <button class="takram-btn primary" @click="confirmUpload"
              :disabled="upload.confirming || (uploadHasDanger && !upload.allowSecrets) || !uploadHasChanges">
              {{ upload.confirming ? '上传中…' : uploadHasChanges ? '确认上传' : '无变动' }}
            </button>
            <button class="takram-btn" @click="upload.visible = false" :disabled="upload.confirming">
              取消
            </button>
          </div>
        </template>

        <div v-if="upload.resultMsg" class="panel-success">{{ upload.resultMsg }}</div>
      </div>
    </div>

    <!-- 下载面板 -->
    <div v-if="download.visible" class="sync-section">
      <div class="section-title">从 GitHub 下载</div>
      <div class="section-body">
        <div v-if="download.loading" class="panel-loading">
          <a-spin /> 正在加载仓库列表…
        </div>

        <div v-else-if="download.error" class="panel-error">{{ download.error }}</div>

        <template v-else-if="download.listing">
          <div class="stat-grid">
            <div class="stat-card green"><div class="stat-value">{{ download.listing.totals.remoteOnly }}</div><div class="stat-label">仅仓库</div></div>
            <div class="stat-card amber"><div class="stat-value">{{ download.listing.totals.different }}</div><div class="stat-label">两边不同</div></div>
            <div class="stat-card slate"><div class="stat-value">{{ download.listing.totals.localOnly }}</div><div class="stat-label">仅本地</div></div>
            <div class="stat-card slate"><div class="stat-value">{{ download.listing.totals.identical }}</div><div class="stat-label">两边一致</div></div>
          </div>

          <!-- 筛选标签 -->
          <div class="filter-tabs">
            <button v-for="opt in downloadFilters" :key="opt.value"
              class="filter-tab" :class="{ active: download.filter === opt.value }"
              @click="download.filter = opt.value">
              {{ opt.label }}
            </button>
          </div>

          <!-- 全选 + 已选计数 -->
          <div class="select-bar">
            <label class="select-all">
              <input type="checkbox" :checked="downloadAllSelected" @change="toggleDownloadAll"
                :disabled="downloadSelectableRows.length === 0" />
              全选可下载 ({{ downloadSelectableRows.length }})
            </label>
            <span class="select-count">已选 {{ download.selected.size }} 个</span>
          </div>

          <!-- 列表 -->
          <div class="change-list download-list">
            <div v-if="downloadVisibleRows.length === 0" class="change-empty">无匹配项</div>
            <div v-for="row in downloadVisibleRows" :key="row.key"
              class="download-row" :class="{ disabled: row.excluded || !isDownloadSelectable(row) }">
              <input type="checkbox"
                :checked="download.selected.has(row.key)"
                @change="toggleDownloadRow(row.key)"
                :disabled="!isDownloadSelectable(row)" />
              <span class="state-badge" :class="row.state">{{ stateLabel[row.state] }}</span>
              <div class="download-info">
                <div class="download-name">{{ row.key }}</div>
                <div v-if="row.excluded" class="download-sub">已排除 — {{ row.excludeReason }}</div>
              </div>
              <div class="download-meta">
                <div v-if="row.state === 'different'" class="text-amber">{{ row.filesDiffering }} 个文件不同</div>
              </div>
            </div>
          </div>

          <div class="btn-group" style="margin-top: 12px;">
            <button class="takram-btn primary" @click="download.confirmOpen = true"
              :disabled="download.applying || download.selected.size === 0">
              {{ download.applying ? '下载中…' : `下载选中的 ${download.selected.size} 个` }}
            </button>
            <button class="takram-btn" @click="download.visible = false" :disabled="download.applying">
              取消
            </button>
          </div>
        </template>

        <div v-if="download.resultMsg" class="panel-success">{{ download.resultMsg }}</div>
      </div>
    </div>

    <!-- 下载确认弹窗 -->
    <a-modal v-model:open="download.confirmOpen" title="确认下载" @ok="applyDownload"
      :confirm-loading="download.applying" ok-text="确认下载" cancel-text="取消">
      <p>即将下载 <strong>{{ download.selected.size }}</strong> 个 skill 到本地。</p>
      <div v-if="downloadOverwriting.length > 0" class="scan-alert warn" style="margin-top: 8px;">
        <div class="scan-title">⚠ 以下 {{ downloadOverwriting.length }} 个 skill 在本机有未上传的修改，会被覆盖：</div>
        <div class="scan-list">
          <div v-for="r in downloadOverwriting" :key="r.key">· {{ r.key }}</div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import IconFont from '../common/IconFont.vue'

interface SkillChange {
  agent: string
  name: string
  vaultDir: string
  status: 'add' | 'update' | 'delete' | 'unchanged'
  filesAdded: number
  filesUpdated: number
  filesDeleted: number
  filesUnchanged: number
}

interface ScanFinding {
  file: string
  line: number
  column: number
  match: string
  kind: string
  severity: 'danger' | 'warn'
}

interface UploadPreview {
  localSkillCount: number
  syncableSkillCount: number
  excludedSkillCount: number
  skillChanges: SkillChange[]
  totals: {
    skillsAdded: number
    skillsUpdated: number
    skillsDeleted: number
    skillsUnchanged: number
    filesAdded: number
    filesUpdated: number
    filesDeleted: number
  }
  scan: { totalFindings: number; danger: number; warn: number; findings: ScanFinding[] }
  skippedFiles: { relPath: string; reason: string }[]
}

type SkillState = 'remote_only' | 'local_only' | 'identical' | 'different'

interface SyncSkillRow {
  key: string
  agent: string
  name: string
  state: SkillState
  localPath: string | null
  localModifiedAt: string | null
  remoteModifiedAt: string | null
  filesInRemote: number
  filesInLocal: number
  filesDiffering: number
  excluded: boolean
  excludeReason: string | null
}

interface DownloadListing {
  vaultHead: string | null
  rows: SyncSkillRow[]
  totals: {
    remoteOnly: number
    localOnly: number
    identical: number
    different: number
    excluded: number
  }
}

type DownloadFilter = 'all' | 'remote_only' | 'different' | 'local_only'

const statusLabel: Record<string, string> = { add: '新增', update: '更新', delete: '删除', unchanged: '未变' }
const stateLabel: Record<string, string> = { remote_only: '新增', different: '不同', local_only: '仅本地', identical: '一致' }
const downloadFilters: { value: DownloadFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'remote_only', label: '仅新增' },
  { value: 'different', label: '有差异' },
  { value: 'local_only', label: '仅本地' },
]

const config = ref({ repoUrl: '', token: '' })
const tokenMasked = ref(false)
const validating = ref(false)
const savingConfig = ref(false)
const validateResult = ref<any>(null)

const upload = reactive({
  visible: false,
  loading: false,
  error: null as string | null,
  preview: null as UploadPreview | null,
  confirming: false,
  allowSecrets: false,
  resultMsg: null as string | null,
})

const download = reactive({
  visible: false,
  loading: false,
  error: null as string | null,
  listing: null as DownloadListing | null,
  filter: 'all' as DownloadFilter,
  selected: new Set<string>(),
  applying: false,
  resultMsg: null as string | null,
  confirmOpen: false,
})

const uploadHasChanges = computed(() => {
  const t = upload.preview?.totals
  return t ? t.skillsAdded + t.skillsUpdated + t.skillsDeleted > 0 : false
})
const uploadHasDanger = computed(() => (upload.preview?.scan.danger ?? 0) > 0)

const downloadVisibleRows = computed(() => {
  const rows = download.listing?.rows || []
  if (download.filter === 'all') return rows
  return rows.filter(r => r.state === download.filter)
})
const downloadSelectableRows = computed(() =>
  downloadVisibleRows.value.filter(r => !r.excluded && (r.state === 'remote_only' || r.state === 'different'))
)
const downloadAllSelected = computed(() =>
  downloadSelectableRows.value.length > 0 && downloadSelectableRows.value.every(r => download.selected.has(r.key))
)
const downloadOverwriting = computed(() =>
  Array.from(download.selected)
    .map(k => download.listing?.rows.find(r => r.key === k))
    .filter((r): r is SyncSkillRow => !!r && r.state === 'different')
)

function isDownloadSelectable(row: SyncSkillRow) {
  return !row.excluded && (row.state === 'remote_only' || row.state === 'different')
}

function toggleDownloadAll() {
  const next = new Set(download.selected)
  if (downloadAllSelected.value) {
    for (const r of downloadSelectableRows.value) next.delete(r.key)
  } else {
    for (const r of downloadSelectableRows.value) next.add(r.key)
  }
  download.selected = next
}

function toggleDownloadRow(key: string) {
  const next = new Set(download.selected)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  download.selected = next
}

const loadConfig = async () => {
  try {
    const res = await fetch('/api/sync/config')
    const data = await res.json()
    if (data.repoUrl) config.value.repoUrl = data.repoUrl
    if (data.hasToken && !config.value.token) {
      config.value.token = '••••••••'
      tokenMasked.value = true
    }
  } catch {}
}

const onTokenFocus = () => {
  if (tokenMasked.value) {
    config.value.token = ''
    tokenMasked.value = false
  }
}

const validateConfig = async () => {
  validating.value = true
  validateResult.value = null
  try {
    let data: any
    if (tokenMasked.value) {
      const res = await fetch('/api/sync/revalidate', { method: 'POST' })
      data = await res.json()
      if (data.ok && data.config) {
        data.fullName = `${data.config.owner}/${data.config.name}`
        data.defaultBranch = data.config.defaultBranch
      }
    } else {
      const res = await fetch('/api/sync/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config.value),
      })
      data = await res.json()
    }
    validateResult.value = data
  } catch {
    validateResult.value = { ok: false, error: '网络错误' }
  } finally {
    validating.value = false
  }
}

const saveConfig = async () => {
  savingConfig.value = true
  try {
    const payload: Record<string, string> = { repoUrl: config.value.repoUrl }
    if (!tokenMasked.value) payload.token = config.value.token
    const res = await fetch('/api/sync/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json()
    if (data.ok) {
      message.success('配置已保存')
      tokenMasked.value = true
      config.value.token = '••••••••'
    } else {
      message.error(data.error || '保存失败')
    }
  } catch {
    message.error('保存失败')
  } finally {
    savingConfig.value = false
  }
}

const deleteConfig = async () => {
  try {
    await fetch('/api/sync/config', { method: 'DELETE' })
    config.value = { repoUrl: '', token: '' }
    validateResult.value = null
    message.success('配置已清除')
  } catch {
    message.error('操作失败')
  }
}

const openUploadPreview = async () => {
  upload.visible = true
  upload.loading = true
  upload.error = null
  upload.preview = null
  upload.allowSecrets = false
  upload.resultMsg = null
  try {
    const res = await fetch('/api/sync/upload/preview', { method: 'POST' })
    const data = await res.json()
    if (!data.ok) {
      upload.error = data.error || '预览失败'
      return
    }
    upload.preview = data.preview
  } catch (e: any) {
    upload.error = e?.message || '预览失败'
  } finally {
    upload.loading = false
  }
}

const confirmUpload = async () => {
  upload.confirming = true
  upload.error = null
  try {
    const res = await fetch('/api/sync/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ allowSecrets: upload.allowSecrets }),
    })
    const data = await res.json()
    if (!data.ok) {
      upload.error = data.error || '上传失败'
      if (data.preview) upload.preview = data.preview
      return
    }
    upload.resultMsg = data.noop ? '没有需要上传的改动' : `上传成功 (${data.sha?.slice(0, 7) || ''})`
    upload.preview = null
    message.success(upload.resultMsg)
  } catch (e: any) {
    upload.error = e?.message || '上传失败'
  } finally {
    upload.confirming = false
  }
}

const openDownloadListing = async () => {
  download.visible = true
  download.loading = true
  download.error = null
  download.listing = null
  download.resultMsg = null
  download.selected = new Set()
  try {
    const res = await fetch('/api/sync/download/listing')
    const data = await res.json()
    if (!data.ok) {
      download.error = data.error || '加载失败'
      return
    }
    download.listing = data.listing
  } catch (e: any) {
    download.error = e?.message || '加载失败'
  } finally {
    download.loading = false
  }
}

const applyDownload = async () => {
  download.applying = true
  download.error = null
  try {
    const res = await fetch('/api/sync/download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys: Array.from(download.selected) }),
    })
    const data = await res.json()
    if (!data.ok) {
      download.error = data.error || '下载失败'
      return
    }
    download.resultMsg = `已下载 ${data.applied.length} 个 skill`
    download.confirmOpen = false
    message.success(download.resultMsg)
    await openDownloadListing()
  } catch (e: any) {
    download.error = e?.message || '下载失败'
  } finally {
    download.applying = false
  }
}

const handleExport = () => {
  window.open('/api/sync/export/tar', '_blank')
}

onMounted(loadConfig)
</script>

<style scoped>
.sync-view {
  max-width: 800px;
}

.sync-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.sync-header h2 {
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: 0.06em;
  margin: 0;
  flex-shrink: 0;
}

.sync-header-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(to right, var(--line), transparent);
}

.sync-tip {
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

.sync-tip p {
  margin: 0;
  font-size: 13px;
  color: var(--ink);
  line-height: 1.6;
}

.sync-section {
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

.btn-group {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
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

.takram-btn.danger {
  border-color: #c53030;
  color: #c53030;
}

.takram-btn.danger:hover:not(:disabled) {
  background: #c53030;
  color: #fff;
}

.validate-result {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  padding: 14px 18px;
  border-radius: 6px;
}

.validate-result.success {
  background: rgba(56, 161, 105, 0.06);
  border: 1px solid rgba(56, 161, 105, 0.15);
}

.validate-result.error {
  background: rgba(197, 48, 48, 0.06);
  border: 1px solid rgba(197, 48, 48, 0.15);
}

.result-title {
  font-weight: 600;
  font-size: 14px;
  color: var(--ink);
}

.result-sub {
  font-size: 12px;
  color: var(--muted);
  margin-top: 2px;
}

.action-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.action-card {
  background: var(--card);
  background-image: var(--paper);
  border-radius: 6px;
  padding: 24px 16px;
  border: 1px solid rgba(45, 42, 38, 0.05);
  box-shadow: 0 1px 3px rgba(45, 42, 38, 0.04);
  text-align: center;
  cursor: pointer;
  transition: transform 0.5s var(--spring), box-shadow 0.4s, border-color 0.3s;
  position: relative;
  overflow: hidden;
}

.action-card::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 0;
  background: linear-gradient(to top, rgba(155, 44, 44, 0.04), transparent);
  transition: height 0.5s var(--smooth);
}

.action-card:hover::after {
  height: 60%;
}

.action-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(45, 42, 38, 0.08);
  border-color: rgba(155, 44, 44, 0.12);
}

.action-card:active {
  transform: translateY(-1px) scale(0.98);
}

.action-icon-svg {
  margin-bottom: 12px;
  color: var(--indigo);
  transition: color 0.3s;
}

.action-card:hover .action-icon-svg {
  color: var(--accent);
}

.action-name {
  font-family: var(--font-serif);
  font-weight: 600;
  font-size: 14px;
  color: var(--indigo);
  margin-bottom: 6px;
  transition: color 0.3s;
}

.action-card:hover .action-name {
  color: var(--accent);
}

.action-desc {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.5;
}

/* --- Upload & Download panels --- */

.panel-loading {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 24px 0;
  color: var(--muted);
  font-size: 13px;
}

.panel-error {
  padding: 12px 16px;
  border-radius: 6px;
  background: rgba(197, 48, 48, 0.06);
  border: 1px solid rgba(197, 48, 48, 0.15);
  color: #c53030;
  font-size: 13px;
}

.panel-success {
  margin-top: 12px;
  padding: 12px 16px;
  border-radius: 6px;
  background: rgba(56, 161, 105, 0.06);
  border: 1px solid rgba(56, 161, 105, 0.15);
  color: #38a169;
  font-size: 13px;
}

.preview-summary {
  font-size: 13px;
  color: var(--ink);
  margin-bottom: 14px;
  line-height: 1.6;
}
.preview-summary .muted {
  color: var(--muted);
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 14px;
}

.stat-card {
  text-align: center;
  padding: 10px 8px;
  border-radius: 6px;
  border: 1px solid transparent;
}
.stat-card.green { background: rgba(56, 161, 105, 0.06); border-color: rgba(56, 161, 105, 0.15); }
.stat-card.amber { background: rgba(214, 158, 46, 0.06); border-color: rgba(214, 158, 46, 0.15); }
.stat-card.red { background: rgba(197, 48, 48, 0.06); border-color: rgba(197, 48, 48, 0.15); }
.stat-card.slate { background: rgba(45, 42, 38, 0.03); border-color: rgba(45, 42, 38, 0.08); }

.stat-value {
  font-size: 20px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.stat-card.green .stat-value { color: #38a169; }
.stat-card.amber .stat-value { color: #d69e2e; }
.stat-card.red .stat-value { color: #c53030; }
.stat-card.slate .stat-value { color: var(--muted); }

.stat-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
  margin-top: 2px;
}

.scan-alert {
  padding: 12px 16px;
  border-radius: 6px;
  margin-bottom: 14px;
  font-size: 12px;
}
.scan-alert.danger {
  background: rgba(197, 48, 48, 0.06);
  border: 1px solid rgba(197, 48, 48, 0.2);
  color: #c53030;
}
.scan-alert.warn {
  background: rgba(214, 158, 46, 0.06);
  border: 1px solid rgba(214, 158, 46, 0.2);
  color: #b7791f;
}

.scan-title {
  font-weight: 600;
  margin-bottom: 6px;
}

.scan-list {
  max-height: 120px;
  overflow-y: auto;
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  line-height: 1.5;
}

.scan-item {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.text-danger { color: #c53030; }
.text-warn { color: #d69e2e; }
.text-muted { color: var(--muted); }
.text-dim { color: var(--muted); opacity: 0.6; }
.text-green { color: #38a169; }
.text-amber { color: #d69e2e; }
.text-red { color: #c53030; }

.secret-confirm {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  cursor: pointer;
  font-size: 12px;
}
.secret-confirm input { width: 14px; height: 14px; }

.change-list {
  border: 1px solid var(--line);
  border-radius: 6px;
  max-height: 240px;
  overflow-y: auto;
}

.change-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  font-size: 12px;
  border-bottom: 1px solid rgba(45, 42, 38, 0.04);
}
.change-row:last-child { border-bottom: none; }

.change-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink);
}

.change-files {
  flex-shrink: 0;
  font-size: 11px;
}

.change-empty {
  padding: 20px;
  text-align: center;
  color: var(--muted);
  font-size: 12px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
  flex-shrink: 0;
}
.status-pill.add { background: rgba(56, 161, 105, 0.1); color: #38a169; }
.status-pill.update { background: rgba(214, 158, 46, 0.1); color: #d69e2e; }
.status-pill.delete { background: rgba(197, 48, 48, 0.1); color: #c53030; }
.status-pill.unchanged { background: rgba(45, 42, 38, 0.06); color: var(--muted); }

/* --- Download-specific --- */

.filter-tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  background: rgba(45, 42, 38, 0.03);
  border-radius: 8px;
  border: 1px solid var(--line);
  width: fit-content;
  margin-bottom: 12px;
}

.filter-tab {
  padding: 4px 12px;
  border-radius: 6px;
  border: none;
  background: transparent;
  font-size: 12px;
  color: var(--muted);
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}
.filter-tab.active {
  background: var(--card);
  color: var(--ink);
  box-shadow: 0 1px 3px rgba(45, 42, 38, 0.08);
}
.filter-tab:hover:not(.active) {
  color: var(--ink);
}

.select-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 8px;
}

.select-all {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}
.select-all input { width: 14px; height: 14px; }

.download-list {
  max-height: 360px;
}

.download-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  font-size: 12px;
  border-bottom: 1px solid rgba(45, 42, 38, 0.04);
}
.download-row:last-child { border-bottom: none; }
.download-row.disabled { opacity: 0.5; }
.download-row input { width: 14px; height: 14px; flex-shrink: 0; }

.state-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
  flex-shrink: 0;
  white-space: nowrap;
}
.state-badge.remote_only { background: rgba(56, 161, 105, 0.1); color: #38a169; }
.state-badge.different { background: rgba(214, 158, 46, 0.1); color: #d69e2e; }
.state-badge.local_only { background: rgba(45, 42, 38, 0.06); color: var(--muted); }
.state-badge.identical { background: rgba(45, 42, 38, 0.04); color: var(--muted); }

.download-info {
  flex: 1;
  min-width: 0;
}

.download-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink);
}

.download-sub {
  font-size: 10px;
  color: var(--muted);
  margin-top: 1px;
}

.download-meta {
  flex-shrink: 0;
  text-align: right;
  font-size: 10px;
}

@media (max-width: 640px) {
  .action-grid {
    grid-template-columns: 1fr;
  }
  .stat-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
