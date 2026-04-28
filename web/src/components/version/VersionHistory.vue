<template>
  <div class="version-history">
    <div class="version-actions">
      <a-button size="small" @click="createSnapshot" :loading="snapshotting">
        创建快照
      </a-button>
      <a-button size="small" @click="loadHistory" :loading="loadingHistory">
        刷新
      </a-button>
    </div>

    <a-spin :spinning="loadingHistory">
      <a-empty v-if="!loadingHistory && history.length === 0" description="暂无版本历史" />

      <a-timeline v-else>
        <a-timeline-item
          v-for="version in history"
          :key="version.id"
          :color="version.source === 'manual' ? 'blue' : 'gray'"
        >
          <div class="version-item">
            <div class="version-header">
              <a-tag :color="version.source === 'manual' ? 'blue' : 'default'" size="small">
                {{ version.source === 'manual' ? '手动' : '自动' }}
              </a-tag>
              <span class="version-id">{{ version.id }}</span>
              <span class="version-time">{{ formatTime(version.timestamp) }}</span>
            </div>
            <div class="version-msg">{{ version.message }}</div>
            <div class="version-ops">
              <a-button type="link" size="small" @click="viewDiff(version)">
                对比当前
              </a-button>
              <a-popconfirm
                title="确定回滚到该版本？"
                ok-text="确认"
                cancel-text="取消"
                @confirm="rollbackTo(version)"
              >
                <a-button type="link" size="small" danger>
                  回滚
                </a-button>
              </a-popconfirm>
            </div>
          </div>
        </a-timeline-item>
      </a-timeline>
    </a-spin>

    <!-- Diff Modal -->
    <a-modal
      v-model:open="diffModalOpen"
      title="版本对比"
      :width="720"
      :footer="null"
    >
      <DiffViewer v-if="diffResult" :diff="diffResult" />
      <a-spin v-else :spinning="loadingDiff" />
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import type { Skill, VersionMeta, DiffResult } from '../../types'
import DiffViewer from './DiffViewer.vue'

const props = defineProps<{
  skill: Skill
}>()

const history = ref<VersionMeta[]>([])
const loadingHistory = ref(false)
const snapshotting = ref(false)
const diffModalOpen = ref(false)
const diffResult = ref<DiffResult | null>(null)
const loadingDiff = ref(false)

const loadHistory = async () => {
  loadingHistory.value = true
  try {
    const res = await fetch(`/api/versions/history?skillPath=${encodeURIComponent(props.skill.realPath)}`)
    const data = await res.json()
    history.value = data.history || []
  } catch {
    message.error('加载版本历史失败')
  } finally {
    loadingHistory.value = false
  }
}

const createSnapshot = async () => {
  snapshotting.value = true
  try {
    await fetch('/api/versions/snapshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        skillPath: props.skill.realPath,
        skillName: props.skill.name,
        message: '手动快照',
      }),
    })
    message.success('快照已创建')
    await loadHistory()
  } catch {
    message.error('创建快照失败')
  } finally {
    snapshotting.value = false
  }
}

const viewDiff = async (version: VersionMeta) => {
  diffModalOpen.value = true
  loadingDiff.value = true
  diffResult.value = null
  try {
    const res = await fetch(
      `/api/versions/diff-current?skillPath=${encodeURIComponent(props.skill.realPath)}&versionId=${version.id}`,
    )
    const data = await res.json()
    if (data.ok) {
      diffResult.value = data.diff
    } else {
      message.error(data.error || '获取 Diff 失败')
    }
  } catch {
    message.error('获取 Diff 失败')
  } finally {
    loadingDiff.value = false
  }
}

const rollbackTo = async (version: VersionMeta) => {
  try {
    const res = await fetch('/api/versions/rollback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        skillPath: props.skill.realPath,
        versionId: version.id,
      }),
    })
    const data = await res.json()
    if (data.ok) {
      message.success('回滚成功')
    } else {
      message.error(data.error || '回滚失败')
    }
  } catch {
    message.error('回滚失败')
  }
}

const formatTime = (iso: string) => {
  try {
    return new Date(iso).toLocaleString('zh-CN')
  } catch {
    return iso
  }
}

onMounted(loadHistory)
</script>

<style scoped>
.version-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.version-item {
  padding: 4px 0;
}

.version-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.version-id {
  font-family: monospace;
  font-size: 12px;
  color: var(--muted, #8A8580);
}

.version-time {
  font-size: 12px;
  color: var(--muted, #8A8580);
  opacity: 0.7;
}

.version-msg {
  font-size: 13px;
  color: var(--ink, #2D2A26);
  opacity: 0.8;
  margin-bottom: 4px;
}

.version-ops {
  display: flex;
  gap: 4px;
}
</style>
