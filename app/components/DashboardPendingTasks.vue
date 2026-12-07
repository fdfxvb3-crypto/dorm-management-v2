<script setup lang="ts">
export interface PendingTaskItem {
  label: string
  count: number
  to: string
  urgent?: boolean
}

defineProps<{
  tasks: PendingTaskItem[]
}>()
</script>

<template>
  <section class="panel" aria-labelledby="tasks-heading">
    <h2 id="tasks-heading" class="panel-title">รายการรอดำเนินการ</h2>
    <ul class="task-list">
      <li v-for="task in tasks" :key="task.label" class="task-row">
        <div class="task-info">
          <span class="task-label">{{ task.label }}</span>
          <span
            class="task-badge"
            :data-empty="task.count === 0"
            :data-urgent="Boolean(task.urgent && task.count > 0)"
          >
            {{ task.count }} รายการ
          </span>
        </div>
        <NuxtLink :to="task.to" class="action-link">
          <span>ตรวจสอบ</span>
          <i class="fi fi-rr-angle-right" aria-hidden="true" />
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.25rem; }
.panel-title { margin: 0 0 .5rem; font-size: 1rem; font-weight: 600; }
.task-list { list-style: none; margin: 0; padding: 0; }
.task-row { display: flex; align-items: center; justify-content: space-between; gap: .75rem; padding: .9rem 0; }
.task-row + .task-row { border-top: 1px solid var(--divider); }
.task-info { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; min-width: 0; }
.task-label { font-weight: 500; font-size: .92rem; color: var(--ink); }
.task-badge { flex-shrink: 0; padding: .16rem .55rem; border-radius: 999px; font-size: .75rem; font-weight: 600; font-variant-numeric: tabular-nums; background: var(--warn-bg); color: var(--warn-ink); }
.task-badge[data-urgent='true'] { background: var(--danger-bg); color: var(--danger-ink); }
.task-badge[data-empty='true'] { background: var(--divider); color: #525252; }
.action-link { display: inline-flex; align-items: center; gap: .25rem; flex-shrink: 0; font-size: .85rem; font-weight: 600; color: var(--ink); text-decoration: none; }
.action-link:hover { text-decoration: underline; }
</style>
