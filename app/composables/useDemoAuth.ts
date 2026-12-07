import { computed } from 'vue'
import { useState } from '#app'
import { useDormDemo } from '~/composables/useDormDemo'

export type DemoRole = 'OWNER' | 'STAFF' | 'TENANT'

export interface DemoAccount {
  id: number
  username: string
  // เฉพาะต้นแบบ Phase 2 เท่านั้น; Phase 4 จะเปลี่ยนเป็นรหัสผ่านที่เข้ารหัสฝั่ง Server
  password: string
  displayName: string
  role: DemoRole
  active: boolean
  // ผูกบัญชีผู้เช่าเข้ากับเลขที่สัญญา (เจ้าของและผู้ดูแลเป็น null)
  rentalId: number | null
}

export const demoRoleLabels: Record<DemoRole, string> = {
  OWNER: 'เจ้าของหอ',
  STAFF: 'ผู้ดูแล',
  TENANT: 'ผู้เช่า',
}

export function useDemoAuth() {
  const { activeRentals } = useDormDemo()

  // บัญชีตัวอย่าง 3 บทบาทสำหรับสาธิต (รีเฟรชแล้วเริ่มใหม่)
  const accounts = useState<DemoAccount[]>('demo-accounts', () => [
    { id: 1, username: 'owner', password: 'demo-owner', displayName: 'เจ้าของหอ (ตัวอย่าง)', role: 'OWNER', active: true, rentalId: null },
    { id: 2, username: 'staff', password: 'demo-staff', displayName: 'ผู้ดูแล (ตัวอย่าง)', role: 'STAFF', active: true, rentalId: null },
    { id: 3, username: 'tenant', password: 'demo-tenant', displayName: 'ผู้เช่า (ตัวอย่าง)', role: 'TENANT', active: true, rentalId: null },
  ])

  // เริ่มต้นที่เจ้าของตัวอย่างเพื่อให้หน้าอื่นสาธิตได้ทันที และสลับบทบาทได้ที่ /login
  const currentUserId = useState<number | null>('demo-current-user-id', () => null)

  const currentUser = computed(() =>
    accounts.value.find(account => account.id === currentUserId.value && account.active) ?? null,
  )

  function login(username: string, password: string): DemoAccount {
    const cleanName = username.trim().toLowerCase()
    if (!cleanName || !password) throw new Error('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน')
    const found = accounts.value.find(account => account.username.toLowerCase() === cleanName)
    if (!found || found.password !== password) throw new Error('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง')
    if (!found.active) throw new Error('บัญชีนี้ถูกปิดการใช้งานแล้ว')
    currentUserId.value = found.id
    return found
  }

  function switchDemoRole(role: DemoRole): DemoAccount {
    const found = accounts.value.find(account => account.role === role && account.active)
    if (!found) throw new Error(`ไม่พบบัญชี${demoRoleLabels[role]}ที่เปิดใช้งานอยู่`)
    currentUserId.value = found.id
    return found
  }

  function logout() {
    currentUserId.value = null
  }

  function changePassword(currentPassword: string, newPassword: string, confirmPassword: string) {
    const user = currentUser.value
    if (!user) throw new Error('กรุณาเข้าสู่ระบบก่อนเปลี่ยนรหัสผ่าน')
    if (user.password !== currentPassword) throw new Error('รหัสผ่านเดิมไม่ถูกต้อง')
    if (newPassword.length < 4) throw new Error('รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร')
    if (newPassword !== confirmPassword) throw new Error('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน')
    if (newPassword === currentPassword) throw new Error('รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม')
    user.password = newPassword
  }

  function createAccount(input: {
    username: string
    password: string
    displayName: string
    role: 'STAFF' | 'TENANT'
    rentalId?: number | null
  }): DemoAccount {
    const actor = currentUser.value
    if (!actor || actor.role === 'TENANT') throw new Error('ไม่มีสิทธิ์จัดการบัญชีผู้ใช้')
    if (input.role === 'STAFF' && actor.role !== 'OWNER') throw new Error('เฉพาะเจ้าของหอเท่านั้นที่สร้างบัญชีผู้ดูแลได้')

    const username = input.username.trim()
    const displayName = input.displayName.trim()
    if (username.length < 3) throw new Error('ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร')
    if (!displayName) throw new Error('กรุณากรอกชื่อที่แสดง')
    if (input.password.length < 4) throw new Error('รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร')
    if (accounts.value.some(account => account.username.toLowerCase() === username.toLowerCase())) {
      throw new Error('ชื่อผู้ใช้นี้มีอยู่แล้ว')
    }

    let boundRentalId: number | null = null
    if (input.role === 'TENANT') {
      const rental = activeRentals.value.find(item => item.id === input.rentalId)
      if (!rental) throw new Error('กรุณาเลือกสัญญาเช่าปัจจุบันที่จะผูกกับบัญชีผู้เช่า')
      boundRentalId = rental.id
    }

    const created: DemoAccount = {
      id: Math.max(0, ...accounts.value.map(account => account.id)) + 1,
      username,
      password: input.password,
      displayName,
      role: input.role,
      active: true,
      rentalId: boundRentalId,
    }
    accounts.value.push(created)
    return created
  }

  function canManageTarget(target: DemoAccount): boolean {
    const actor = currentUser.value
    if (!actor || target.role === 'OWNER' || target.id === actor.id) return false
    if (actor.role === 'OWNER') return true
    return actor.role === 'STAFF' && target.role === 'TENANT'
  }

  function toggleAccountActive(targetId: number) {
    const target = accounts.value.find(account => account.id === targetId)
    if (!target || !canManageTarget(target)) throw new Error('ไม่มีสิทธิ์เปลี่ยนสถานะบัญชีนี้')
    target.active = !target.active
  }

  function resetAccountPassword(targetId: number, newPassword: string) {
    const target = accounts.value.find(account => account.id === targetId)
    if (!target || !canManageTarget(target)) throw new Error('ไม่มีสิทธิ์รีเซ็ตรหัสผ่านบัญชีนี้')
    if (newPassword.length < 4) throw new Error('รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร')
    target.password = newPassword
  }

  return {
    accounts,
    currentUser,
    demoRoleLabels,
    login,
    switchDemoRole,
    logout,
    changePassword,
    createAccount,
    canManageTarget,
    toggleAccountActive,
    resetAccountPassword,
  }
}
