<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useDemoAuth } from '~/composables/useDemoAuth'

const { currentUser, demoRoleLabels } = useDemoAuth()
const route = useRoute()
const mobileMenuOpen = ref(false)

// ปิดเมนูมือถืออัตโนมัติเมื่อกดเปลี่ยนหน้า
watch(() => route.fullPath, () => {
  mobileMenuOpen.value = false
})

// ตัวอักษรย่อสำหรับวงกลมโปรไฟล์ด้านล่าง Sidebar
const userInitial = computed(() => currentUser.value?.displayName.trim().slice(0, 2) || 'ผช')

// จัดกลุ่มเมนู Sidebar ตามบทบาทที่ล็อกอินอยู่ พร้อมไอคอน Flaticon UIcons (fi-rr-*)
const menuGroups = computed(() => {
  const role = currentUser.value?.role
  if (!role) return [{ title: 'ระบบ', items: [{ label: 'เข้าสู่ระบบ', to: '/login', icon: 'fi-rr-sign-in-alt' }] }]
  if (role === 'TENANT') {
    return [{ title: 'บัญชีของฉัน', items: [{ label: 'ยอดค่าเช่าของฉัน', to: '/tenant/my-billing', icon: 'fi-rr-receipt' }] }]
  }
  return [
    {
      title: 'งานห้องพัก',
      items: [
        { label: 'ภาพรวม', to: '/', icon: 'fi-rr-home' },
        { label: 'ห้องพัก', to: '/staff/room', icon: 'fi-rr-bed' },
        { label: 'การจอง', to: '/staff/bookings', icon: 'fi-rr-calendar' },
        { label: 'สัญญาเช่า', to: '/staff/rentals', icon: 'fi-rr-document' },
        { label: 'คืนห้อง', to: '/staff/checkouts', icon: 'fi-rr-door-open' },
      ],
    },
    {
      title: 'การเงิน',
      items: [
        { label: 'ออกบิลและรับชำระ', to: '/staff/billing', icon: 'fi-rr-file-invoice' },
        { label: 'รายจ่ายและอนุมัติ', to: '/staff/expenses', icon: 'fi-rr-wallet' },
        { label: 'รายงาน', to: '/staff/reports', icon: 'fi-rr-chart-histogram' },
      ],
    },
    { title: 'ระบบ', items: [{ label: 'บัญชีผู้ใช้', to: '/staff/users', icon: 'fi-rr-users' }] },
  ]
})
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand-row">
        <p class="brand-title">ระบบบริหารจัดการหอพัก</p>
        <button
          type="button"
          class="menu-toggle"
          :aria-expanded="mobileMenuOpen"
          aria-controls="sidebar-nav"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <i class="fi" :class="mobileMenuOpen ? 'fi-rr-cross' : 'fi-rr-menu-burger'" aria-hidden="true" />
          <span>{{ mobileMenuOpen ? 'ปิด' : 'เมนู' }}</span>
        </button>
      </div>

      <div id="sidebar-nav" class="sidebar-body" :data-open="mobileMenuOpen">
        <nav aria-label="เมนูจัดการหอพัก" class="sidebar-nav">
          <div v-for="group in menuGroups" :key="group.title" class="nav-group">
            <p class="nav-group-title">{{ group.title }}</p>
            <ul class="nav-list">
              <li v-for="item in group.items" :key="item.to">
                <NuxtLink :to="item.to" class="nav-link">
                  <i class="fi nav-icon" :class="item.icon" aria-hidden="true" />
                  <span>{{ item.label }}</span>
                </NuxtLink>
              </li>
            </ul>
          </div>
        </nav>

        <div class="sidebar-footer">
          <div class="user-chip">
            <span class="avatar" aria-hidden="true">{{ userInitial }}</span>
            <div class="user-meta">
              <p class="user-name">{{ currentUser ? currentUser.displayName : 'ยังไม่ได้เข้าสู่ระบบ' }}</p>
              <p v-if="currentUser" class="user-role">{{ demoRoleLabels[currentUser.role] }}</p>
            </div>
          </div>
          <NuxtLink to="/login" class="switch-link">
            <i class="fi fi-rr-sign-out-alt" aria-hidden="true" />
            <span>ออกจากระบบ</span>
          </NuxtLink>
        </div>
      </div>
    </aside>

    <main class="main-content">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  display: grid;
  grid-template-columns: 16rem 1fr;
  min-height: 100vh;
  background: var(--bg);
  color: var(--ink);
}
.sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding: 1.35rem 1rem;
  background: var(--sidebar-bg);
  color: var(--sidebar-ink);
  border-right: 1px solid var(--sidebar-border);
}
.sidebar a:focus-visible,
.sidebar button:focus-visible {
  outline-color: var(--sidebar-ink);
}
.brand-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .75rem;
  padding: 0 .5rem 1rem;
  border-bottom: 1px solid var(--sidebar-border);
}
.brand-title {
  margin: 0;
  font-weight: 700;
  font-size: 1rem;
  letter-spacing: -.01em;
  line-height: 1.35;
  color: var(--sidebar-ink);
}
.menu-toggle {
  display: none;
  align-items: center;
  gap: .4rem;
  min-height: 2.75rem;
  padding: .45rem .85rem;
  border: 1px solid var(--sidebar-border);
  border-radius: .55rem;
  background: var(--sidebar-surface);
  color: var(--sidebar-ink);
  font: inherit;
  cursor: pointer;
}
.sidebar-body { display: flex; flex-direction: column; flex: 1; gap: 1.25rem; }
.sidebar-nav { display: grid; gap: 1.1rem; }
.nav-group-title {
  margin: 0 0 .4rem;
  padding-inline: .75rem;
  font-size: .75rem;
  font-weight: 600;
  letter-spacing: .04em;
  color: var(--sidebar-muted);
}
.nav-list { list-style: none; margin: 0; padding: 0; display: grid; gap: .2rem; }
.nav-link {
  display: flex;
  align-items: center;
  gap: .7rem;
  min-height: 2.6rem;
  padding: .55rem .8rem;
  border-radius: .6rem;
  color: var(--sidebar-link);
  text-decoration: none;
  font-size: .9rem;
  transition: background-color .15s ease, color .15s ease;
}
.nav-icon { font-size: 1rem; width: 1.15rem; flex-shrink: 0; opacity: .85; }
.nav-link:hover { background: var(--sidebar-surface); color: var(--sidebar-ink); }
.nav-link.router-link-exact-active {
  background: var(--sidebar-active-bg);
  color: var(--sidebar-active-ink);
  font-weight: 600;
}
.nav-link.router-link-exact-active .nav-icon { opacity: 1; }
.sidebar-footer {
  margin-top: auto;
  padding-top: 1rem;
  border-top: 1px solid var(--sidebar-border);
  display: grid;
  gap: .6rem;
}
.user-chip {
  display: flex;
  align-items: center;
  gap: .65rem;
  padding: .6rem .7rem;
  border: 1px solid var(--sidebar-border);
  border-radius: .75rem;
  background: var(--sidebar-surface);
}
.avatar {
  width: 2.1rem;
  height: 2.1rem;
  border-radius: 999px;
  background: var(--primary);
  color: var(--sidebar-active-ink);
  display: grid;
  place-items: center;
  font-size: .76rem;
  font-weight: 700;
  flex-shrink: 0;
}
.user-meta { min-width: 0; }
.user-name {
  margin: 0;
  font-size: .86rem;
  font-weight: 600;
  color: var(--sidebar-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.user-role { margin: 0; font-size: .76rem; color: var(--sidebar-muted); }
.switch-link {
  display: inline-flex;
  align-items: center;
  gap: .5rem;
  min-height: 2.5rem;
  padding: .4rem .75rem;
  border-radius: .55rem;
  font-size: .84rem;
  color: var(--sidebar-muted);
  text-decoration: none;
  transition: background-color .15s ease, color .15s ease;
}
.switch-link:hover { background: var(--sidebar-surface); color: var(--sidebar-ink); }
.main-content { min-width: 0; padding: 1.75rem 2rem; }
.main-content > :deep(*) { width: 100%; margin-inline: auto; }

@media (max-width: 820px) {
  .app-shell { grid-template-columns: 1fr; }
  .sidebar {
    position: sticky;
    top: 0;
    z-index: 20;
    height: auto;
    max-height: 100vh;
    border-right: 0;
    border-bottom: 1px solid var(--sidebar-border);
    padding: .85rem 1rem;
    gap: .75rem;
  }
  .brand-row { padding: 0; border-bottom: 0; }
  .menu-toggle { display: inline-flex; }
  .sidebar-body { padding-top: .75rem; border-top: 1px solid var(--sidebar-border); }
  .sidebar-body[data-open='false'] { display: none; }
  .main-content { padding: 1.25rem 1rem; }
}

@media print {
  .app-shell { display: block; background: #ffffff; }
  .sidebar { display: none; }
  .main-content { padding: 0; }
}
</style>
