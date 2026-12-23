<script setup lang="ts">
import { ref } from 'vue'
import { useDemoAuth } from '~/composables/useDemoAuth'
import { useDormDemo } from '~/composables/useDormDemo'

const {
  accounts, currentUser, demoRoleLabels,
  createAccount, canManageTarget, toggleAccountActive, resetAccountPassword,
} = useDemoAuth()
const { activeRentals } = useDormDemo()

const form = ref({
  role: 'TENANT' as 'STAFF' | 'TENANT',
  username: '',
  displayName: '',
  password: '',
  rentalId: '' as number | '',
})
const errorMessage = ref('')
const successMessage = ref('')

function submitCreate() {
  errorMessage.value = ''
  successMessage.value = ''
  try {
    const created = createAccount({
      role: form.value.role,
      username: form.value.username,
      displayName: form.value.displayName,
      password: form.value.password,
      rentalId: form.value.role === 'TENANT' ? Number(form.value.rentalId) : null,
    })
    successMessage.value = `สร้างบัญชี ${created.username} (${demoRoleLabels[created.role]}) แล้ว`
    form.value = { role: 'TENANT', username: '', displayName: '', password: '', rentalId: '' }
  } catch (error) {
    errorMessage.value = (error as Error).message
  }
}
const resetTargetId = ref<number | null>(null)
const resetPasswordValue = ref('')

function handleToggle(id: number) {
  errorMessage.value = ''
  successMessage.value = ''
  try {
    toggleAccountActive(id)
  } catch (error) {
    errorMessage.value = (error as Error).message
  }
}

function submitReset(id: number) {
  errorMessage.value = ''
  successMessage.value = ''
  try {
    resetAccountPassword(id, resetPasswordValue.value)
    successMessage.value = 'รีเซ็ตรหัสผ่านตัวอย่างแล้ว'
    resetTargetId.value = null
    resetPasswordValue.value = ''
  } catch (error) {
    errorMessage.value = (error as Error).message
  }
}
</script>

<template>
  <main class="users-page">
        <header class="page-header">
      <div>
        <h1>จัดการบัญชีผู้ใช้</h1>
        <p class="subtitle">สร้างบัญชีผู้เช่าผูกสัญญา จัดการสิทธิ์ เปิด–ปิดการใช้งาน และรีเซ็ตรหัสผ่าน</p>
      </div>
      <div class="header-pills">
        <p class="count-pill">ทั้งหมด {{ accounts.length }} บัญชี</p>
      </div>
    </header>

    <p v-if="!currentUser || currentUser.role === 'TENANT'" role="alert" class="alert-box error">
      หน้านี้สำหรับเจ้าของหอและผู้ดูแลเท่านั้น (<NuxtLink to="/login">สลับบทบาท</NuxtLink>)
    </p>

    <template v-else>
      <form class="panel" @submit.prevent="submitCreate">
        <h2>เพิ่มบัญชีใหม่</h2>
        <div class="fields">
          <label class="field">
            <span>บทบาท</span>
            <select v-model="form.role">
              <option value="TENANT">ผู้เช่า (ผูกสัญญา)</option>
              <option v-if="currentUser.role === 'OWNER'" value="STAFF">ผู้ดูแล</option>
            </select>
          </label>
          <label v-if="form.role === 'TENANT'" class="field">
            <span>สัญญาเช่าปัจจุบัน</span>
            <select v-model="form.rentalId" required>
              <option value="" disabled>เลือกสัญญาเช่า</option>
              <option v-for="rental in activeRentals" :key="rental.id" :value="rental.id">
                #{{ rental.id }} · ห้อง {{ rental.roomNumber }} · {{ rental.tenantName }}
              </option>
            </select>
          </label>
        </div>
        <div class="fields">
          <label class="field">
            <span>ชื่อผู้ใช้</span>
            <input v-model="form.username" minlength="3" placeholder="อย่างน้อย 3 ตัวอักษร" required>
          </label>
          <label class="field">
            <span>ชื่อที่แสดง</span>
            <input v-model="form.displayName" placeholder="เช่น คุณสมศรี ห้อง 101" required>
          </label>
          <label class="field">
            <span>รหัสผ่านเริ่มต้น</span>
            <input v-model="form.password" type="password" minlength="4" placeholder="อย่างน้อย 4 ตัวอักษร" required>
          </label>
        </div>
        <p v-if="errorMessage" role="alert" class="alert-box error">{{ errorMessage }}</p>
        <p v-if="successMessage" role="status" class="alert-box ok">{{ successMessage }}</p>
        <div class="actions">
          <button type="submit" class="primary-btn">สร้างบัญชี</button>
        </div>
      </form>
             <section class="panel" aria-label="รายการบัญชีทั้งหมด">
        <div class="card-head">
          <h2>บัญชีในระบบ</h2>
          <span class="count-pill">{{ accounts.length }} บัญชี</span>
        </div>
        <div class="card-list">
          <article v-for="acc in accounts" :key="acc.id" class="sub-card">
            <div class="card-head">
              <h3>{{ acc.displayName }} <span class="username">@{{ acc.username }}</span></h3>
              <span class="status-pill" :data-tone="acc.active ? 'ok' : 'muted'">
                {{ acc.active ? 'เปิดใช้งาน' : 'ปิดใช้งาน' }}
              </span>
            </div>
            <p class="detail-line">บทบาท: {{ demoRoleLabels[acc.role] }}</p>
            <p v-if="acc.rentalId" class="hint">ผูกกับสัญญา #{{ acc.rentalId }}</p>

            <div v-if="canManageTarget(acc)" class="actions">
              <button type="button" class="secondary-btn" @click="handleToggle(acc.id)">
                {{ acc.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน' }}
              </button>
              <button type="button" class="secondary-btn" @click="resetTargetId = acc.id; resetPasswordValue = ''">
                รีเซ็ตรหัสผ่าน
              </button>
            </div>

            <form v-if="resetTargetId === acc.id" class="reset-box" @submit.prevent="submitReset(acc.id)">
              <label class="field">
                <span>รหัสผ่านใหม่</span>
                <input v-model="resetPasswordValue" type="password" minlength="4" placeholder="อย่างน้อย 4 ตัวอักษร" required>
              </label>
              <div class="actions">
                <button type="submit" class="primary-btn">ยืนยันรีเซ็ต</button>
                <button type="button" class="secondary-btn" @click="resetTargetId = null">ยกเลิก</button>
              </div>
            </form>
          </article>
        </div>
      </section>
    </template>
  </main>
</template>

<style scoped>
/* โครงสร้างหลักและส่วนหัว */
.users-page { max-width: 72rem; display: grid; gap: 1.25rem; color: var(--ink); }
.page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
.page-header h1 { margin: 0; font-size: 1.55rem; font-weight: 600; letter-spacing: -.02em; line-height: 1.25; }
.subtitle { margin: .2rem 0 0; font-size: .88rem; color: var(--muted); }
.header-pills { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
.count-pill { margin: 0; padding: .35rem .8rem; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); font-size: .84rem; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }

/* กล่องเนื้อหา ฟอร์ม และปุ่มกด */
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.25rem; display: grid; gap: 1rem; }
.panel h2 { margin: 0; font-size: 1rem; font-weight: 600; }
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: .85rem; }
.field { display: grid; min-width: 0; gap: .35rem; font-size: .86rem; font-weight: 500; color: var(--ink); }
.field input,
.field select { min-width: 0; width: 100%; min-height: 2.75rem; padding: .55rem .75rem; border: 1px solid var(--border); border-radius: .55rem; background: var(--surface); color: var(--ink); font: inherit; }
.actions { display: flex; flex-wrap: wrap; gap: .6rem; }
.primary-btn,
.secondary-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 2.75rem; padding: .5rem 1.05rem; border-radius: .6rem; font: inherit; font-size: .88rem; font-weight: 600; cursor: pointer; transition: background-color .15s ease; }
.primary-btn { border: 0; background: var(--cta); color: #ffffff; }
.primary-btn:hover { background: var(--cta-hover); }
.secondary-btn { border: 1px solid var(--border); background: var(--surface); color: var(--ink); }
.secondary-btn:hover { background: var(--bg); }
.alert-box { margin: 0; padding: .7rem .9rem; border-radius: .6rem; font-size: .86rem; font-weight: 500; }
.alert-box.ok { background: var(--ok-bg); color: var(--ok-ink); }
.alert-box.error { background: var(--danger-bg); color: var(--danger-ink); }

/* การ์ดบัญชี ป้ายสถานะ และกล่องรีเซ็ตรหัสผ่าน */
.card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; }
.card-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: .85rem; }
.sub-card { display: grid; gap: .5rem; align-content: start; padding: 1rem; border: 1px solid var(--border); border-radius: .85rem; background: var(--bg); overflow-wrap: anywhere; }
.sub-card h3 { margin: 0; font-size: .95rem; font-weight: 600; }
.username { font-weight: 500; color: var(--muted); }
.detail-line { margin: 0; font-size: .88rem; }
.hint { margin: 0; font-size: .84rem; color: var(--muted); }
.status-pill { display: inline-block; padding: .16rem .6rem; border-radius: 999px; font-size: .75rem; font-weight: 600; }
.status-pill[data-tone='ok'] { background: var(--ok-bg); color: var(--ok-ink); }
.status-pill[data-tone='muted'] { background: var(--divider); color: var(--muted); }
.reset-box { display: grid; gap: .75rem; margin-top: .25rem; padding: .85rem; border: 1px solid var(--border); border-radius: .65rem; background: var(--surface); }
</style>