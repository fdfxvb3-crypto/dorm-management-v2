<!-- หน้า /staff/room รวม TypeScript, HTML และ CSS; ตรรกะจัดการห้องร่วมอยู่ใน useRoomList.ts -->
<script setup lang="ts">
import { ref } from 'vue'
import { useRoomList } from '~/composables/useRoomList'

// <script setup> เปิดให้ template ใช้ตัวแปรด้านล่างได้โดยตรง ไม่ต้อง return จาก setup
// รายการห้องร่วม ฟอร์ม การค้นหา และการบันทึกยังอยู่ใน useRoomList.ts
const {
  rooms, roomTypes, roomStatuses, search, statusFilter, visibleRooms,
  form, editingId, errorMessage, successMessage, resetForm, editRoom, saveRoom,
} = useRoomList()

// ชื่อตรงกับ ref ใน input ด้านล่าง ใช้โฟกัสช่องเลขห้องเมื่อกดแก้ไข
const roomNumberInput = ref<HTMLInputElement | null>(null)
</script>

<template>
  <div class="room-page">
    <header class="page-header">
      <div>
        <h1>ห้องพัก</h1>
        <p class="subtitle">จัดการข้อมูลห้องพัก ชั้น ประเภท ค่าเช่า และรายการอุปกรณ์</p>
      </div>
      <p class="count-pill">ทั้งหมด {{ rooms.length }} ห้อง</p>
    </header>

    <section class="panel" :data-editing="editingId !== null" aria-labelledby="room-form-title">
      <div class="panel-header">
        <h2 id="room-form-title">{{ editingId === null ? 'เพิ่มห้องพัก' : 'แก้ไขข้อมูลห้องพัก' }}</h2>
        <span v-if="editingId !== null" class="editing-tag">กำลังแก้ไขห้อง {{ form.number }}</span>
      </div>
      <!-- v-model ผูกช่องกรอกกับ form ใน useRoomList.ts; submit เรียก saveRoom เพื่อตรวจและบันทึก -->
      <form @submit.prevent="saveRoom">
        <div class="fields">
          <label class="field">
            <span>เลขห้อง</span>
            <!-- ถ้าจะเปลี่ยนคำใบ้ ให้เพิ่ม placeholder ใน input บรรทัดถัดไป; v-model ต้องตรงกับ form.number -->
            <input ref="roomNumberInput" v-model="form.number" placeholder="เช่น 104" required>
          </label>
          <label class="field">
            <span>ชั้น</span>
            <input v-model.trim="form.floor" inputmode="numeric" placeholder="เช่น 1">
          </label>
          <label class="field">
            <span>ประเภทห้อง</span>
            <select v-model="form.type">
              <option v-for="type in roomTypes" :key="type" :value="type">{{ type }}</option>
            </select>
          </label>
          <label class="field">
            <span>ค่าเช่าต่อเดือน (บาท)</span>
            <input v-model.number="form.rent" type="number" min="0.01" step="0.01" placeholder="เช่น 3500" required>
          </label>
          <label class="field">
            <span>สถานะ</span>
            <select v-model="form.status">
              <option v-for="(label, status) in roomStatuses" :key="status" :value="status">{{ label }}</option>
            </select>
          </label>
          <label class="field field-wide">
            <span>อุปกรณ์ในห้อง (คั่นด้วยเครื่องหมายจุลภาค)</span>
            <input v-model="form.equipmentText" placeholder="เช่น เตียง, ตู้เสื้อผ้า, เครื่องปรับอากาศ">
          </label>
        </div>
        <p v-if="errorMessage" role="alert" class="alert-box error">{{ errorMessage }}</p>
        <p v-if="successMessage" role="status" class="alert-box success">{{ successMessage }}</p>
        <div class="actions">
          <button type="submit" class="primary-btn">{{ editingId === null ? '+ เพิ่มห้องพัก' : 'บันทึกการแก้ไข' }}</button>
          <button v-if="editingId !== null" type="button" class="secondary-btn" @click="resetForm">ยกเลิก</button>
        </div>
      </form>
    </section>

    <section class="panel" aria-labelledby="room-list-title">
      <div class="list-toolbar">
        <div>
          <h2 id="room-list-title">รายการห้องพัก</h2>
          <p class="hint">แสดง {{ visibleRooms.length }} จาก {{ rooms.length }} ห้อง</p>
        </div>
        <!-- ถ้ารายการไม่ครบ ให้ตรวจ search/statusFilter ที่ใช้คำนวณ visibleRooms -->
        <div class="filter-group">
          <label class="field">
            <span>ค้นหาตามเลขห้อง</span>
            <input v-model="search" type="search" placeholder="เช่น 101">
          </label>
          <label class="field">
            <span>กรองตามสถานะ</span>
            <select v-model="statusFilter">
              <option value="">ทุกสถานะ</option>
              <option v-for="(label, status) in roomStatuses" :key="status" :value="status">{{ label }}</option>
            </select>
          </label>
        </div>
      </div>

      <p v-if="!visibleRooms.length" class="empty-state">ไม่พบห้องที่ตรงกับเงื่อนไขการค้นหา</p>
      <div v-else class="table-wrap">
        <table aria-labelledby="room-list-title">
          <thead>
            <tr>
              <th scope="col">เลขห้อง</th>
              <th scope="col">ชั้น</th>
              <th scope="col">ประเภทห้อง</th>
              <th scope="col">อุปกรณ์</th>
              <th scope="col" class="rent">ค่าเช่า (บาท/เดือน)</th>
              <th scope="col">สถานะ</th>
              <th scope="col" class="col-action">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            <!-- แก้ข้อความหัวคอลัมน์ใน thead และค่าที่แสดงในแถวนี้; เพิ่มฟิลด์ต้องแก้ Room และ form ด้วย -->
            <tr v-for="room in visibleRooms" :key="room.id" :data-selected="editingId === room.id">
              <th scope="row" class="room-no">{{ room.number }}</th>
              <td>{{ room.floor || '—' }}</td>
              <td>{{ room.type }}</td>
              <td class="equipment-cell">{{ room.equipment.join(', ') || '—' }}</td>
              <td class="rent">{{ room.rent.toLocaleString('th-TH') }}</td>
              <td>
                <span class="status-pill" :data-status="room.status">{{ roomStatuses[room.status] }}</span>
              </td>
              <td class="col-action">
                <button
                  type="button"
                  class="row-btn"
                  :aria-label="'แก้ไขห้อง ' + room.number"
                  @click="editRoom(room); roomNumberInput?.focus()"
                >
                  แก้ไข
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.room-page { max-width: 72rem; display: grid; gap: 1.25rem; }
.page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
.page-header h1 { margin: 0; font-size: 1.65rem; line-height: 1.25; }
.subtitle { margin: .2rem 0 0; font-size: .9rem; color: var(--muted); }
.count-pill { margin: 0; padding: .35rem .8rem; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); font-size: .85rem; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }

.panel { background: var(--surface); border: 1px solid var(--border); border-radius: .85rem; padding: 1.25rem; display: grid; gap: 1rem; }
.panel[data-editing='true'] { border-top: 3px solid var(--primary); }
.panel-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; }
.panel h2 { margin: 0; font-size: 1.08rem; }
.editing-tag { padding: .2rem .65rem; border-radius: 999px; background: var(--primary-soft); color: var(--primary); font-size: .8rem; font-weight: 600; }

.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); gap: .85rem; }
.field { display: grid; gap: .35rem; font-size: .86rem; font-weight: 500; color: var(--ink); }
.field-wide { grid-column: span 2; }
.field input,
.field select { min-width: 0; width: 100%; min-height: 2.75rem; padding: .55rem .75rem; border: 1px solid var(--border); border-radius: .55rem; background: var(--surface); color: var(--ink); font: inherit; }

.alert-box { margin: .9rem 0 0; padding: .65rem .85rem; border-radius: .55rem; font-size: .88rem; font-weight: 500; }
.alert-box.error { background: var(--danger-bg); color: var(--danger-ink); }
.alert-box.success { background: var(--ok-bg); color: var(--ok-ink); }

.actions { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1rem; }
.primary-btn,
.secondary-btn,
.row-btn { min-height: 2.75rem; padding: .5rem 1.05rem; border-radius: .55rem; font: inherit; font-size: .9rem; font-weight: 600; cursor: pointer; transition: opacity .15s ease, background-color .15s ease; }
.primary-btn { border: 0; background: var(--cta); color: #ffffff; }
.primary-btn:hover { opacity: .92; }
.secondary-btn { border: 1px solid var(--border); background: var(--surface); color: var(--ink); }
.secondary-btn:hover { background: var(--bg); }

.list-toolbar { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 1rem; }
.hint { margin: .2rem 0 0; font-size: .85rem; color: var(--muted); }
.filter-group { display: flex; flex-wrap: wrap; gap: .75rem; }
.filter-group .field { min-width: 11rem; }
.empty-state { margin: .5rem 0 0; padding: 1.25rem; border-radius: .65rem; background: var(--bg); color: var(--muted); text-align: center; }

.table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: .65rem; }
table { width: 100%; border-collapse: collapse; min-width: 40rem; }
thead { background: var(--bg); }
th, td { padding: .75rem .85rem; border-bottom: 1px solid var(--border); text-align: left; font-size: .9rem; }
tbody tr:last-child th,
tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover { background: #fafcfc; }
tbody tr[data-selected='true'] { background: var(--primary-soft); }
.room-no { font-weight: 700; font-variant-numeric: tabular-nums; }
.equipment-cell { color: var(--muted); }
.rent { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
.col-action { text-align: right; }

.status-pill { display: inline-block; padding: .2rem .6rem; border-radius: 999px; font-size: .78rem; font-weight: 600; }
.status-pill[data-status='OCCUPIED'] { background: var(--primary-soft); color: var(--primary); }
.status-pill[data-status='VACANT'] { background: var(--ok-bg); color: var(--ok-ink); }
.status-pill[data-status='MAINTENANCE'] { background: var(--warn-bg); color: var(--warn-ink); }

.row-btn { min-height: 2.25rem; padding: .35rem .8rem; border: 1px solid var(--border); background: var(--surface); color: var(--primary); font-size: .84rem; }
.row-btn:hover { background: var(--primary-soft); border-color: var(--primary); }

@media (max-width: 720px) {
  .field-wide { grid-column: auto; }
  .filter-group { width: 100%; }
  .filter-group .field { flex: 1 1 10rem; }
}
</style>
