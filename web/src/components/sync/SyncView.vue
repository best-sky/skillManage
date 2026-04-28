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
        <div class="action-card" @click="handleUpload">
          <IconFont name="upload" :size="32" class="action-icon-svg" />
          <div class="action-name">上传 Skills</div>
          <div class="action-desc">将本地 Skills 推送到 GitHub</div>
        </div>
        <div class="action-card" @click="handleDownload">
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
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import IconFont from '../common/IconFont.vue'

const config = ref({ repoUrl: '', token: '' })
const validating = ref(false)
const savingConfig = ref(false)
const validateResult = ref<any>(null)

const loadConfig = async () => {
  try {
    const res = await fetch('/api/sync/config')
    const data = await res.json()
    if (data.repoUrl) config.value.repoUrl = data.repoUrl
  } catch {}
}

const validateConfig = async () => {
  validating.value = true
  validateResult.value = null
  try {
    const res = await fetch('/api/sync/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config.value),
    })
    validateResult.value = await res.json()
  } catch {
    validateResult.value = { ok: false, error: '网络错误' }
  } finally {
    validating.value = false
  }
}

const saveConfig = async () => {
  savingConfig.value = true
  try {
    const res = await fetch('/api/sync/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config.value),
    })
    const data = await res.json()
    if (data.ok) {
      message.success('配置已保存')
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

const handleUpload = () => { message.info('上传功能开发中...') }
const handleDownload = () => { message.info('下载功能开发中...') }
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

@media (max-width: 640px) {
  .action-grid {
    grid-template-columns: 1fr;
  }
}
</style>
