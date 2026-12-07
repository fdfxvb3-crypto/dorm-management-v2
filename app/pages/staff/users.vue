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
    <NuxtLink to="/">กลับหน้าแรก</NuxtLink>
    <h1>จัดการบัญชีผู้ใช้</h1>

    <p v-if="!currentUser || currentUser.role === 'TENANT'" role="alert">
      หน้านี้สำหรับเจ้าของหอและผู้ดูแลเท่านั้น (<NuxtLink to="/login">สลับบทบาท</NuxtLink>)
    </p>

    <template v-else>
      <form class="panel" @submit.prevent="submitCreate">
        <h2>เพิ่มบัญชีใหม่</h2>
        <label>บทบาท
          <select v-model="form.role">
            <option value="TENANT">ผู้เช่า (ผูกสัญญา)</option>
            <option v-if="currentUser.role === 'OWNER'" value="STAFF">ผู้ดูแล</option>
          </select>
        </label>
        <label v-if="form.role === 'TENANT'">สัญญาเช่าปัจจุบัน
          <select v-model="form.rentalId" required>
            <option value="" disabled>เลือกสัญญาเช่า</option>
            <option v-for="rental in activeRentals" :key="rental.id" :value="rental.id">
              #{{ rental.id }} · ห้อง {{ rental.roomNumber }} · {{ rental.tenantName }}
            </option>
          </select>
        </label>
        <label>ชื่อผู้ใช้<input v-model="form.username" minlength="3" required></label>
        <label>ชื่อที่แสดง<input v-model="form.displayName" required></label>
        <label>รหัสผ่านเริ่มต้น<input v-model="form.password" type="password" minlength="4" required></label>
        <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
        <p v-if="successMessage" role="status">{{ successMessage }}</p>
        <button type="submit">สร้างบัญชี</button>
      </form>
            <section aria-label="รายการบัญชีทั้งหมด">
        <h2>บัญชีในระบบ ({{ accounts.length }})</h2>
        <article v-for="acc in accounts" :key="acc.id" class="panel">
          <h3>{{ acc.displayName }} (@{{ acc.username }})</h3>
          <p>บทบาท: {{ demoRoleLabels[acc.role] }} · สถานะ: {{ acc.active ? 'เปิดใช้งาน' : 'ปิดใช้งาน' }}</p>
          <p v-if="acc.rentalId">ผูกกับสัญญา #{{ acc.rentalId }}</p>

          <template v-if="canManageTarget(acc)">
            <button type="button" @click="handleToggle(acc.id)">
              {{ acc.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน' }}
            </button>
            <button type="button" @click="resetTargetId = acc.id; resetPasswordValue = ''">
              รีเซ็ตรหัสผ่าน
            </button>
          </template>

          <form v-if="resetTargetId === acc.id" @submit.prevent="submitReset(acc.id)">
            <label>รหัสผ่านใหม่<input v-model="resetPasswordValue" type="password" minlength="4" required></label>
            <button type="submit">ยืนยันรีเซ็ต</button>
            <button type="button" @click="resetTargetId = null">ยกเลิก</button>
          </form>
        </article>
      </section>
    </template>
  </main>
</template>

<style scoped>
.users-page { max-width: 52rem; margin-inline: auto; padding: 2rem 1rem; font-family: system-ui, sans-serif; color: #0f172a; }
.panel { border: 1px solid #cbd5e1; border-radius: .75rem; padding: 1rem; margin-block: 1rem; }
label { display: grid; gap: .4rem; margin-block: .5rem; }
input, select, button { padding: .6rem; font: inherit; border: 1px solid #64748b; border-radius: .35rem; box-sizing: border-box; }
input, select { width: 100%; }
button { cursor: pointer; margin-right: .5rem; }
[role="alert"] { color: #b91c1c; }
</style>