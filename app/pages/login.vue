<script setup lang="ts">
import { ref } from 'vue'
import { navigateTo } from '#app'
import { useDemoAuth, type DemoRole } from '~/composables/useDemoAuth'

// หน้าเข้าสู่ระบบไม่แสดง Sidebar กลางของ default layout
definePageMeta({ layout: false })

const { currentUser, demoRoleLabels, login, switchDemoRole, logout } = useDemoAuth()
const username = ref('')
const password = ref('')
const errorMessage = ref('')

function redirectByRole(role: DemoRole) {
  return navigateTo(role === 'TENANT' ? '/tenant/my-billing' : '/')
}

function submitLogin() {
  errorMessage.value = ''
  try {
    const user = login(username.value, password.value)
    redirectByRole(user.role)
  } catch (error) {
    errorMessage.value = (error as Error).message
  }
}

function quickSwitch(role: DemoRole) {
  errorMessage.value = ''
  try {
    const user = switchDemoRole(role)
    redirectByRole(user.role)
  } catch (error) {
    errorMessage.value = (error as Error).message
  }
}
</script>

<template>
  <main class="auth-shell">
    <section class="auth-card" aria-labelledby="login-title">
      <header class="auth-header">
        <p class="eyebrow">ระบบบริหารจัดการหอพัก</p>
        <h1 id="login-title">เข้าสู่ระบบ</h1>
        <p class="subtitle">
          ยังไม่มีบัญชี? ติดต่อเจ้าของหอหรือผู้ดูแลเพื่อเปิดสิทธิ์ใช้งาน
        </p>
      </header>

      <div v-if="currentUser" class="session-banner">
        <span>กำลังใช้งาน: <strong>{{ currentUser.displayName }}</strong> ({{ demoRoleLabels[currentUser.role] }})</span>
        <button type="button" class="ghost-btn" @click="logout">ออกจากระบบ</button>
      </div>

      <form class="auth-form" @submit.prevent="submitLogin">
        <label class="field">
          <span>ชื่อผู้ใช้</span>
          <input
            v-model="username"
            autocomplete="username"
            placeholder="เช่น owner, staff, tenant"
            required
          >
        </label>

        <label class="field">
          <span>รหัสผ่าน</span>
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            placeholder="กรอกรหัสผ่านของคุณ"
            required
          >
          <span class="field-hint">บัญชีตัวอย่าง: owner / demo-owner, staff / demo-staff, tenant / demo-tenant</span>
        </label>

        <p v-if="errorMessage" class="error-box" role="alert">{{ errorMessage }}</p>

        <button type="submit" class="dark-submit-btn">เข้าสู่ระบบ</button>
      </form>

      <section class="demo-section" aria-label="สลับบทบาทสาธิต">
        <p class="demo-title">เข้าใช้งานด่วนสำหรับสาธิต (Phase 2)</p>
        <div class="roles">
          <button type="button" class="role-btn" @click="quickSwitch('OWNER')">เจ้าของหอ</button>
          <button type="button" class="role-btn" @click="quickSwitch('STAFF')">ผู้ดูแล</button>
          <button type="button" class="role-btn" @click="quickSwitch('TENANT')">ผู้เช่า</button>
        </div>
      </section>

      <p class="legal-note">
        การใช้งานระบบนี้อยู่ภายใต้ข้อกำหนดการเข้าถึงข้อมูลและความเป็นส่วนตัวของหอพัก
      </p>
    </section>
  </main>
</template>

<style scoped>
/* เทียบสัดส่วนจาก Tailwind: soft neutral bg, max-w-md (28rem), rounded-2xl (1rem), subtle shadow + thin border */
.auth-shell {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 2rem 1.25rem;
  background: var(--bg);
}

.auth-card {
  width: min(100%, 28rem);
  padding: 2.25rem 2rem;
  border-radius: 1rem;
  border: 1px solid var(--border);
  background: var(--surface);
  box-shadow: 0 10px 30px -12px rgba(15, 23, 42, 0.12), 0 2px 6px -2px rgba(15, 23, 42, 0.05);
  display: grid;
  gap: 1.5rem;
}

.auth-header {
  display: grid;
  gap: 0.4rem;
}

.eyebrow {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--muted);
}

.auth-header h1 {
  margin: 0;
  font-size: 1.65rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--ink);
  line-height: 1.25;
}

.subtitle {
  margin: 0;
  font-size: 0.9rem;
  color: var(--muted);
  line-height: 1.5;
}

.session-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  padding: 0.85rem 1rem;
  border-radius: 0.75rem;
  background: var(--primary-soft);
  border: 1px solid var(--border);
  font-size: 0.86rem;
  color: var(--ink);
}

.ghost-btn {
  min-height: 2.25rem;
  padding: 0.35rem 0.8rem;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  background: var(--surface);
  color: var(--ink);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}

.ghost-btn:hover {
  background: var(--bg);
}

.auth-form {
  display: grid;
  gap: 1.15rem;
}

.field {
  display: grid;
  gap: 0.45rem;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--ink);
}

.field input {
  width: 100%;
  min-height: 2.9rem;
  padding: 0.7rem 0.9rem;
  border: 1px solid var(--border);
  border-radius: 0.65rem;
  background: var(--surface);
  color: var(--ink);
  font: inherit;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.field input::placeholder {
  color: var(--muted);
}

.field input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(23, 23, 23, 0.08);
  outline: none;
}

.field-hint {
  font-size: 0.78rem;
  font-weight: 400;
  color: var(--muted);
  line-height: 1.45;
}

.error-box {
  margin: 0;
  padding: 0.75rem 0.95rem;
  border-radius: 0.65rem;
  background: var(--danger-bg);
  border: 1px solid var(--danger-bg);
  color: var(--danger-ink);
  font-size: 0.86rem;
}

.dark-submit-btn {
  width: 100%;
  min-height: 3rem;
  padding: 0.75rem 1rem;
  border: 0;
  border-radius: 0.65rem;
  background: var(--cta);
  color: var(--surface);
  font: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.dark-submit-btn:hover {
  background: var(--cta-hover);
}

.demo-section {
  padding-top: 1.25rem;
  border-top: 1px solid var(--border);
  display: grid;
  gap: 0.65rem;
}

.demo-title {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--muted);
}

.roles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.55rem;
}

.role-btn {
  min-height: 2.75rem;
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 0.6rem;
  background: var(--bg);
  color: var(--ink);
  font: inherit;
  font-size: 0.86rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.role-btn:hover {
  background: var(--primary-soft);
  border-color: var(--muted);
}

.legal-note {
  margin: 0;
  padding-top: 0.25rem;
  font-size: 0.78rem;
  color: var(--muted);
  text-align: center;
  line-height: 1.5;
}

@media (max-width: 480px) {
  .auth-card {
    padding: 1.75rem 1.25rem;
  }
}
</style>
