import { defineNuxtRouteMiddleware, navigateTo } from '#app'
import { useDemoAuth } from '~/composables/useDemoAuth'

export default defineNuxtRouteMiddleware((to) => {
  const { currentUser } = useDemoAuth()

  // 1. ยังไม่ล็อกอิน -> พาไปหน้า /login เสมอ (ยกเว้นหน้า /login เอง)
  if (!currentUser.value) {
    if (to.path !== '/login') return navigateTo('/login')
    return
  }

  // 2. ผู้เช่าห้ามเข้าโซนหลังบ้าน (/staff/*) และหน้าภาพรวมทั้งหอ (/)
  if (currentUser.value.role === 'TENANT' && (to.path === '/' || to.path.startsWith('/staff'))) {
    return navigateTo('/tenant/my-billing')
  }

  // 3. เจ้าของ/ผู้ดูแลไม่เข้าหน้าบิลเฉพาะผู้เช่า (/tenant/*)
  if (currentUser.value.role !== 'TENANT' && to.path.startsWith('/tenant')) {
    return navigateTo('/')
  }
})
