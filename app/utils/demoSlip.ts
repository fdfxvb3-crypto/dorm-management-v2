// รูปเก็บในหน่วยความจำของต้นแบบเท่านั้น ถ้าต่อใช้งานจริงต้องให้ server ตรวจไฟล์และเก็บแบบมีสิทธิ์เข้าถึง
export interface DemoSlip {
  name: string
  mime: string
  size: number
  dataUrl: string
}

// จุดแก้ชนิด/ขนาดรูป: ต้องแก้ accept ใน BillingPaymentForm.vue และชุดทดสอบให้ตรงกันด้วย
export const MAX_SLIP_BYTES = 2 * 1024 * 1024
const allowedTypes = ['image/png', 'image/jpeg', 'image/webp']

export function validateSlipFile(mime: string, size: number) {
  if (!allowedTypes.includes(mime)) throw new Error('เลือกรูปสลิป PNG, JPEG หรือ WebP')
  if (!Number.isInteger(size) || size <= 0 || size > MAX_SLIP_BYTES) throw new Error('รูปสลิปต้องมีขนาดไม่เกิน 2 MiB และไม่เป็นไฟล์ว่าง')
}

export function validateDemoSlip(slip: DemoSlip) {
  if (!slip || typeof slip.name !== 'string' || !slip.name.trim() || slip.name.length > 255) throw new Error('ชื่อไฟล์สลิปไม่ถูกต้อง')
  validateSlipFile(slip.mime, slip.size)
  // ไม่เชื่อแค่นามสกุล: ตรวจ data URL, จำนวนไบต์ และลายเซ็นชนิดรูปก่อนบันทึก
  if (typeof slip.dataUrl !== 'string' || slip.dataUrl.length > Math.ceil(MAX_SLIP_BYTES / 3) * 4 + 100) throw new Error('ข้อมูลรูปสลิปไม่ถูกต้อง')
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(slip.dataUrl)
  if (!match || match[1] !== slip.mime) throw new Error('ชนิดข้อมูลรูปสลิปไม่ตรงกับไฟล์')
  let bytes: string
  try { bytes = atob(match[2]!) } catch { throw new Error('อ่านข้อมูลรูปสลิปไม่ได้') }
  if (bytes.length !== slip.size) throw new Error('ขนาดรูปสลิปไม่ตรงกับข้อมูล')
  const png = bytes.slice(0, 8) === '\x89PNG\r\n\x1a\n'
  const jpeg = bytes.charCodeAt(0) === 255 && bytes.charCodeAt(1) === 216 && bytes.charCodeAt(2) === 255
  const webp = bytes.slice(0, 4) === 'RIFF' && bytes.slice(8, 12) === 'WEBP'
  if (!(slip.mime === 'image/png' ? png : slip.mime === 'image/jpeg' ? jpeg : webp)) throw new Error('เนื้อหาไฟล์ไม่ใช่รูปชนิดที่ระบุ')
}

export async function readDemoSlip(file: File): Promise<DemoSlip> {
  // ฟังก์ชันนี้ถูกเรียกจากเหตุการณ์เลือกไฟล์ใน browser จึงไม่แตะ FileReader/Image ระหว่าง SSR
  validateSlipFile(file.type, file.size)
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('อ่านรูปไม่ได้'))
    reader.onerror = () => reject(new Error('อ่านไฟล์สลิปไม่สำเร็จ'))
    reader.onabort = () => reject(new Error('การอ่านรูปถูกยกเลิก'))
    reader.readAsDataURL(file)
  })
  const slip = { name: file.name, mime: file.type, size: file.size, dataUrl }
  validateDemoSlip(slip)
  // ให้ตัวถอดรหัสภาพตรวจเพิ่ม กันไฟล์ที่มีแค่ลายเซ็นรูปแต่เปิดดูจริงไม่ได้
  const image = new Image()
  image.src = dataUrl
  try { await image.decode() } catch { throw new Error('ไฟล์นี้เปิดเป็นรูปไม่ได้ กรุณาเลือกรูปใหม่') }
  return slip
}
