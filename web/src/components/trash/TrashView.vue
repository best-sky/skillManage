<template>
  <div class="trash-view">
    <div class="trash-header">
      <h2>回收站</h2>
      <div class="header-line"></div>
      <button class="takram-btn" @click="loadTrash" :disabled="loading">
        {{ loading ? '刷新中…' : '刷新' }}
      </button>
    </div>

    <div v-if="items.length > 0" class="trash-tip">
      <IconFont name="clock" :size="16" class="tip-icon-svg" />
      <span>回收站中的 Skill 将在 7 天后自动清理</span>
    </div>

    <div v-if="loading && items.length === 0" class="loading-state">
      <a-spin size="large" />
    </div>

    <div v-else-if="items.length === 0" class="empty-state">
      <IconFont name="delete" :size="40" class="empty-icon-svg" />
      <div class="empty-text">回收站为空</div>
    </div>

    <div v-else class="trash-list">
      <div v-for="item in items" :key="item.id" class="trash-item">
        <div class="item-avatar"><IconFont name="delete" :size="20" /></div>
        <div class="item-info">
          <div class="item-name">{{ item.skillName }}</div>
          <div class="item-path">{{ item.originalPath }}</div>
        </div>
        <div class="item-tags">
          <span class="tag" :class="{ urgent: item.daysRemaining <= 1, warning: item.daysRemaining <= 3 && item.daysRemaining > 1 }">
            {{ item.daysRemaining }} 天后过期
          </span>
          <span v-if="item.scope !== 'unknown'" class="tag scope">
            {{ item.scope === 'global' ? '全局' : '项目级' }}
          </span>
          <span v-if="item.isSymlink" class="tag">符号链接</span>
        </div>
        <div class="item-actions">
          <button class="takram-btn primary" @click="restore(item)" :disabled="busyIds.has(item.id)">
            恢复
          </button>
          <a-popconfirm
            title="确定永久删除？"
            description="此操作不可撤销。"
            ok-text="删除"
            cancel-text="取消"
            ok-type="danger"
            @confirm="permanentDelete(item)"
          >
            <button class="takram-btn danger" :disabled="busyIds.has(item.id)">
              永久删除
            </button>
          </a-popconfirm>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import type { TrashEntry } from '../../types'
import IconFont from '../common/IconFont.vue'

const emit = defineEmits<{
  countChange: [count: number]
  restored: []
}>()

const items = ref<TrashEntry[]>([])
const loading = ref(false)
const busyIds = ref(new Set<string>())

const loadTrash = async () => {
  loading.value = true
  try {
    const res = await fetch('/api/trash')
    const data = await res.json()
    if (data.ok) {
      items.value = data.items || []
      emit('countChange', items.value.length)
    }
  } catch {
    message.error('加载回收站失败')
  } finally {
    loading.value = false
  }
}

const restore = async (item: TrashEntry) => {
  busyIds.value.add(item.id)
  try {
    const res = await fetch(`/api/trash/${item.id}/restore`, { method: 'POST' })
    const data = await res.json()
    if (data.ok) {
      message.success(`已恢复 ${item.skillName}`)
      await loadTrash()
      emit('restored')
    } else {
      message.error(data.error || '恢复失败')
    }
  } catch {
    message.error('恢复失败')
  } finally {
    busyIds.value.delete(item.id)
  }
}

const permanentDelete = async (item: TrashEntry) => {
  busyIds.value.add(item.id)
  try {
    const res = await fetch(`/api/trash/${item.id}`, { method: 'DELETE' })
    const data = await res.json()
    if (data.ok) {
      message.success('已永久删除')
      await loadTrash()
    } else {
      message.error(data.error || '删除失败')
    }
  } catch {
    message.error('删除失败')
  } finally {
    busyIds.value.delete(item.id)
  }
}

onMounted(loadTrash)
</script>

<style scoped>
.trash-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.trash-header h2 {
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

.trash-tip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 6px;
  background: var(--accent-soft);
  border: 1px solid var(--accent-mid);
  margin-bottom: 20px;
  font-size: 13px;
  color: var(--ink);
}

.tip-icon-svg {
  flex-shrink: 0;
  color: var(--accent);
}

.loading-state {
  display: flex;
  justify-content: center;
  padding: 60px 0;
}

.empty-state {
  text-align: center;
  padding: 60px 0;
}

.empty-icon-svg {
  color: var(--muted);
  margin-bottom: 12px;
}

.empty-text {
  font-size: 14px;
  color: var(--muted);
}

.trash-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.trash-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  background: var(--card);
  background-image: var(--paper);
  border: 1px solid rgba(45, 42, 38, 0.05);
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(45, 42, 38, 0.04);
  transition: transform 0.3s var(--spring), box-shadow 0.3s, border-color 0.3s;
}

.trash-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(45, 42, 38, 0.06);
  border-color: rgba(155, 44, 44, 0.08);
}

.item-avatar {
  font-size: 24px;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(45, 42, 38, 0.04);
}

.item-info {
  flex: 1;
  min-width: 0;
}

.item-name {
  font-family: var(--font-serif);
  font-weight: 600;
  font-size: 14px;
  color: var(--indigo);
}

.item-path {
  font-size: 12px;
  color: var(--muted);
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-tags {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.tag {
  font-size: 11px;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(237, 228, 218, 0.55);
  color: #6B6560;
  border: 1px solid rgba(45, 42, 38, 0.06);
}

.tag.scope {
  background: rgba(155, 44, 44, 0.09);
  color: #7A2B2B;
}

.tag.urgent {
  background: rgba(197, 48, 48, 0.1);
  color: #c53030;
  border-color: rgba(197, 48, 48, 0.15);
}

.tag.warning {
  background: rgba(221, 107, 32, 0.1);
  color: #c05621;
  border-color: rgba(221, 107, 32, 0.15);
}

.item-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.takram-btn {
  padding: 6px 16px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 12px;
  cursor: pointer;
  transition: background 0.3s, color 0.3s, transform 0.3s var(--spring), box-shadow 0.3s;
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

@media (max-width: 720px) {
  .trash-item {
    flex-wrap: wrap;
  }
  .item-tags, .item-actions {
    width: 100%;
    margin-top: 8px;
  }
}
</style>
