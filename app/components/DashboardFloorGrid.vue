<script setup lang="ts">
export interface FloorRoomItem {
  id: number
  number: string
  floor: string
  type: string
  rent: number
  status: 'VACANT' | 'OCCUPIED' | 'MAINTENANCE'
}

export interface FloorGroup {
  floor: string
  items: FloorRoomItem[]
}

defineProps<{
  roomsByFloor: FloorGroup[]
  statusLabels: Record<FloorRoomItem['status'], string>
}>()
</script>

<template>
  <section class="panel" aria-labelledby="rooms-heading">
    <div class="panel-header">
      <h2 id="rooms-heading">ผังห้องพักตามชั้น</h2>
      <NuxtLink to="/staff/room" class="text-link">จัดการห้องทั้งหมด</NuxtLink>
    </div>

    <p v-if="!roomsByFloor.length" class="empty-note">
      ยังไม่มีห้องพัก เพิ่มห้องที่หน้าห้องพักเพื่อเริ่มใช้งาน
    </p>

    <div v-else class="floor-list">
      <div v-for="group in roomsByFloor" :key="group.floor" class="floor-row">
        <p class="floor-label">ชั้น {{ group.floor }}</p>
        <div class="room-grid">
          <div v-for="room in group.items" :key="room.id" class="room-tile">
            <div class="tile-top">
              <p class="room-number">{{ room.number }}</p>
              <span class="status-pill" :data-status="room.status">{{ statusLabels[room.status] }}</span>
            </div>
            <p class="room-meta">{{ room.type }} · {{ room.rent.toLocaleString('th-TH') }} ฿</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.25rem; }
.panel-header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1rem; }
.panel-header h2 { margin: 0; font-size: 1rem; font-weight: 600; }
.text-link { color: var(--muted); font-size: .85rem; font-weight: 500; text-decoration: none; }
.text-link:hover { color: var(--ink); text-decoration: underline; }
.empty-note { margin: 0; color: var(--muted); font-size: .9rem; }
.floor-list { display: grid; gap: 1rem; }
.floor-row { display: grid; grid-template-columns: 4rem 1fr; gap: .75rem; align-items: start; }
.floor-row + .floor-row { padding-top: 1rem; border-top: 1px solid var(--divider); }
.floor-label { margin: .55rem 0 0; font-size: .85rem; font-weight: 600; color: var(--muted); }
.room-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr)); gap: .65rem; }
.room-tile { display: grid; gap: .4rem; padding: .8rem .9rem; background: var(--surface); border: 1px solid var(--border); border-radius: .75rem; }
.tile-top { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
.room-number { margin: 0; font-size: 1rem; font-weight: 700; font-variant-numeric: tabular-nums; }
.room-meta { margin: 0; font-size: .82rem; color: var(--muted); font-variant-numeric: tabular-nums; }
.status-pill { padding: .16rem .55rem; border-radius: 999px; font-size: .74rem; font-weight: 600; }
.status-pill[data-status='OCCUPIED'] { background: var(--divider); color: #525252; }
.status-pill[data-status='VACANT'] { background: var(--ok-bg); color: var(--ok-ink); }
.status-pill[data-status='MAINTENANCE'] { background: var(--warn-bg); color: var(--warn-ink); }

@media (max-width: 640px) {
  .floor-row { grid-template-columns: 1fr; gap: .45rem; }
  .floor-label { margin: 0; }
}
</style>
