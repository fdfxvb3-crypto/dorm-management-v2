<!-- หน้า /checkouts เป็นขั้นตอนปิดสัญญา; การคำนวณแยกอยู่ useDemoCheckout.ts -->
<script setup lang="ts">
import { money } from '~/utils/demoBilling'
import { useDemoCheckout } from '~/composables/useDemoCheckout'

// หน้าใช้ state และฟังก์ชันจาก composable เพื่อให้เชื่อมข้อมูลห้อง สัญญา และบิลชุดเดียวกัน
const {
  activeRentals, closedRentals, records, form, returnDateLimit, selectedRental,
  checkoutForRental, errorMessage, successMessage, preview, pendingRefunds, refundForms, selectRental, checkQuote, completeCheckout, confirmRefund,
} = useDemoCheckout()
</script>

<template>
  <main class="checkout-page">
    <header class="page-header">
      <div>
        <h1>คืนห้อง</h1>
        <p class="subtitle">ตรวจหนี้ค้าง คำนวณน้ำไฟส่วนสุดท้าย หักเงินประกัน และปิดสัญญา</p>
      </div>
      <div class="header-pills">
        <p class="count-pill">สัญญาที่เปิดอยู่ {{ activeRentals.length }} ห้อง</p>
        <p v-if="pendingRefunds.length" class="count-pill warn">
          รอคืนประกัน {{ pendingRefunds.length }} รายการ
        </p>
      </div>
    </header>
       <form v-if="activeRentals.length" class="panel" @submit.prevent="checkQuote">
      <h2>ข้อมูลคืนห้อง</h2>
      <!-- เลือกสัญญาเพื่อให้ selectRental เติมอัตราจากบิลล่าสุดหรือค่าที่หน้าบิลตั้งไว้ -->
            <div class="fields">
        <label class="field">
          <span>สัญญาที่ต้องการปิด</span>
          <select v-model="form.rentalId" required @change="selectRental">
            <option value="" disabled>เลือกห้องและผู้เช่า</option>
            <option v-for="rental in activeRentals" :key="rental.id" :value="rental.id">
              #{{ rental.id }} · ห้อง {{ rental.roomNumber }} · {{ rental.tenantName }}
            </option>
          </select>
        </label>

        <label class="field">
          <span>วันที่คืนห้อง</span>
          <input v-model="form.returnDate" type="date" :min="returnDateLimit" :max="returnDateLimit" required>
        </label>
      </div>

      <section v-if="selectedRental" class="sub-section" aria-labelledby="unbilled-units-heading">
        <h3 id="unbilled-units-heading">หน่วยน้ำไฟที่ยังไม่เคยออกบิล</h3>
        <p class="hint">กรอกจำนวนหน่วยที่ใช้หลังจากบิลล่าสุดถึงวันคืนห้อง</p>
        <div class="fields">
          <label class="field"><span>หน่วยน้ำ</span><input v-model="form.waterUnits" type="number" min="0" step="1" required></label>
          <label class="field"><span>ค่าน้ำต่อหน่วย (บาท)</span><input v-model="form.waterRate" type="number" min="0" step="0.01" required></label>
          <label class="field"><span>หน่วยไฟ</span><input v-model="form.electricityUnits" type="number" min="0" step="1" required></label>
          <label class="field"><span>ค่าไฟต่อหน่วย (บาท)</span><input v-model="form.electricityRate" type="number" min="0" step="0.01" required></label>
        </div>
      </section>

      <section v-if="selectedRental" class="sub-section" aria-labelledby="final-cost-heading">
        <h3 id="final-cost-heading">ค่าเสียหายและหมายเหตุ</h3>
        <div class="fields">
          <label class="field"><span>ค่าเสียหาย (บาท)</span><input v-model="form.damage" type="number" min="0" step="0.01" required></label>
          <label class="field"><span>ค่าใช้จ่ายอื่น (บาท)</span><input v-model="form.other" type="number" min="0" step="0.01" required></label>
        </div>
        <label class="field">
          <span>หมายเหตุ</span>
          <textarea v-model="form.note" maxlength="1000" rows="3" placeholder="ระบุรายละเอียดความเสียหายหรือบันทึกเพิ่มเติม (ถ้ามี)"></textarea>
        </label>
      </section>

      <div class="actions">
        <button type="submit" class="secondary-btn">ตรวจยอดจากระบบ</button>
      </div>

            <section v-if="preview.data" class="quote" aria-labelledby="settlement-heading" aria-live="polite">
        <h3 id="settlement-heading">สรุปยอดก่อนปิดสัญญา · อยู่ครบ {{ preview.data.monthsStayed }} เดือน</h3>
        <dl>
          <div><dt>บิลค้างรวมค่าปรับถึงวันคืน</dt><dd>{{ money(preview.data.priorDebtCents) }}</dd></div>
          <div><dt>เงินประกันส่วนที่ยังค้างชำระ</dt><dd>{{ money(preview.data.securityDueCents) }}</dd></div>
          <div><dt>น้ำ {{ preview.data.water.units }} หน่วย × {{ money(preview.data.water.rateCents) }}/หน่วย</dt><dd>{{ money(preview.data.water.amountCents) }}</dd></div>
          <div><dt>ไฟ {{ preview.data.electricity.units }} หน่วย × {{ money(preview.data.electricity.rateCents) }}/หน่วย</dt><dd>{{ money(preview.data.electricity.amountCents) }}</dd></div>
          <div><dt>ค่าเสียหายและค่าอื่น</dt><dd>{{ money(preview.data.damageCents + preview.data.otherCents) }}</dd></div>
          <div class="row-total"><dt>ยอดหนี้ทั้งหมดก่อนหักประกัน</dt><dd>{{ money(preview.data.totalDebtCents) }}</dd></div>
          <div><dt>เงินประกันที่ถืออยู่</dt><dd>{{ money(preview.data.heldDepositCents) }}</dd></div>
          <div><dt>ริบเงินประกัน</dt><dd>{{ money(preview.data.forfeitedCents) }}</dd></div>
          <div><dt>ใช้ประกันหักหนี้</dt><dd>{{ money(preview.data.appliedCents) }}</dd></div>
          <div class="row-highlight"><dt>ยอดคงเหลือที่จะออกบิลให้ชำระที่หน้าออกบิล</dt><dd>{{ money(preview.data.debtRemainingCents) }}</dd></div>
          <div class="row-highlight ok"><dt>ต้องคืนเงินจริง</dt><dd>{{ money(preview.data.refundDueCents) }}</dd></div>
        </dl>

        <p v-if="preview.data.debtRemainingCents > 0" class="alert-box warn">ระบบจะสร้างบิลยอดคงเหลือให้อัตโนมัติหลังปิดสัญญา แล้วไปรับชำระเต็มยอดพร้อมหลักฐานที่หน้าออกบิล</p>
        <p v-if="preview.data.refundDueCents > 0" class="alert-box warn">เงินประกันส่วนที่ต้องคืนจะยืนยันแยกด้านล่าง ห้องจะยังถูกกันไว้จนกว่าหนี้และเงินคืนจะเคลียร์ครบ</p>
        <p v-if="preview.data.debtRemainingCents === 0 && preview.data.refundDueCents === 0" class="alert-box ok">ยอดเคลียร์ครบและไม่มีเงินประกันค้างคืน ห้องจะว่างตั้งแต่วันถัดจากวันคืน</p>
        <div class="actions">
          <button type="button" class="primary-btn" @click="completeCheckout">ยืนยันปิดสัญญาและออกบิลยอดคงเหลือ</button>
        </div>
      </section>

      <p v-else-if="form.rentalId" role="status" class="hint">{{ preview.error }}</p>
      <p v-if="errorMessage" role="alert" class="alert-box error">{{ errorMessage }}</p>
    </form>
    <p v-else class="panel hint">ไม่มีสัญญาปัจจุบันให้คืนห้อง</p>
    <p v-if="successMessage" role="status" class="alert-box ok">{{ successMessage }}</p>

    <section v-if="pendingRefunds.length" class="panel" aria-labelledby="pending-refunds-heading">
      <h2 id="pending-refunds-heading">ยืนยันคืนเงินประกัน</h2>
      <p class="hint">กรอกยอดที่คืนจริงและหลักฐานอ้างอิง ห้องจะว่างเมื่อคืนเงินจริงและหนี้บิลค้างเคลียร์ครบแล้ว</p>
      <form v-for="record in pendingRefunds" :key="record.id" class="sub-card" @submit.prevent="confirmRefund(record.id)">
        <h3>ห้อง {{ record.roomNumber }} · {{ record.tenantName }} · คืน {{ money(record.refundDueCents) }}</h3>
        <div class="fields">
          <label class="field">
            <span>ยอดคืนเงินจริง (บาท)</span>
            <input v-model="refundForms[record.id]!.amount" type="number" min="0" step="0.01" required>
          </label>
          <label class="field">
            <span>หลักฐานคืนเงินจริง</span>
            <input v-model="refundForms[record.id]!.evidenceRef" minlength="3" maxlength="200" placeholder="เช่น เลขอ้างอิงสลิป" required>
          </label>
        </div>
        <div class="actions">
          <button type="submit" class="primary-btn">ยืนยันคืนเงินจริง</button>
        </div>
      </form>
    </section>
    <p v-if="errorMessage && !activeRentals.length" role="alert" class="alert-box error">{{ errorMessage }}</p>

    <section class="panel">
      <div class="card-head">
        <h2>ประวัติการคืนห้อง</h2>
        <span class="count-pill">{{ closedRentals.length }} รายการ</span>
      </div>
      <p v-if="!closedRentals.length" class="hint">ยังไม่มีประวัติคืนห้อง</p>
      <article v-for="rental in closedRentals" :key="rental.id" class="sub-card">
        <div class="card-head">
          <h3>ห้อง {{ rental.roomNumber }} · {{ rental.tenantName }}</h3>
          <span
            v-if="checkoutForRental(rental.id)"
            class="status-pill"
            :data-tone="checkoutForRental(rental.id)!.refundDueCents === 0 ? 'muted' : checkoutForRental(rental.id)!.refundStatus === 'PENDING' ? 'warn' : 'ok'"
          >
            {{ checkoutForRental(rental.id)!.refundDueCents === 0 ? 'ไม่มียอดคืน' : checkoutForRental(rental.id)!.refundStatus === 'PENDING' ? 'รอคืนเงินจริง' : 'คืนแล้ว' }}
          </span>
        </div>
        <p class="hint">สัญญา #{{ rental.id }} · {{ rental.startDate }} ถึง {{ rental.returnDate }}</p>
        <template v-if="checkoutForRental(rental.id)">
          <p class="detail-line">คืนห้อง #{{ checkoutForRental(rental.id)?.id }} · น้ำ {{ checkoutForRental(rental.id)!.water.units }} หน่วย = {{ money(checkoutForRental(rental.id)!.water.amountCents) }} · ไฟ {{ checkoutForRental(rental.id)!.electricity.units }} หน่วย = {{ money(checkoutForRental(rental.id)!.electricity.amountCents) }}</p>
          <p class="detail-line">รับหนี้แล้ว {{ money(checkoutForRental(rental.id)!.debtCollectedCents) }} · หนี้คงเหลือ {{ money(checkoutForRental(rental.id)!.debtRemainingCents) }} · ริบประกัน {{ money(checkoutForRental(rental.id)!.forfeitedCents) }} · ใช้หักหนี้ {{ money(checkoutForRental(rental.id)!.appliedCents) }} · คืน {{ money(checkoutForRental(rental.id)!.refundDueCents) }}</p>
          <p v-if="checkoutForRental(rental.id)!.note" class="hint">หมายเหตุ: {{ checkoutForRental(rental.id)!.note }}</p>
          <p class="hint">อ้างอิงรับประกัน {{ checkoutForRental(rental.id)!.depositEvidenceRef || '—' }} · รับหนี้ {{ checkoutForRental(rental.id)!.paymentEvidenceRef || '—' }} · คืนประกัน {{ checkoutForRental(rental.id)!.refundEvidenceRef || '—' }}</p>
        </template>
      </article>
    </section>
  </main>
</template>

<style scoped>
.actions { display: flex; flex-wrap: wrap; gap: .6rem; }
.primary-btn,
.secondary-btn { display: inline-flex; align-items: center; justify-content: center; gap: .45rem; min-height: 2.75rem; padding: .5rem 1.05rem; border-radius: .6rem; font: inherit; font-size: .88rem; font-weight: 600; cursor: pointer; transition: background-color .15s ease; }
.primary-btn { border: 0; background: var(--cta); color: #ffffff; }
.primary-btn:hover { background: var(--cta-hover); }
.secondary-btn { border: 1px solid var(--border); background: var(--surface); color: var(--ink); }
.secondary-btn:hover { background: var(--bg); }
.checkout-page { max-width: 72rem; display: grid; gap: 1.25rem; color: var(--ink); }
.page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
.page-header h1 { margin: 0; font-size: 1.55rem; font-weight: 600; letter-spacing: -.02em; line-height: 1.25; }
.subtitle { margin: .2rem 0 0; font-size: .88rem; color: var(--muted); }
.header-pills { display: flex; flex-wrap: wrap; gap: .5rem; }
.count-pill { margin: 0; padding: .35rem .8rem; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); font-size: .84rem; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }
.count-pill.warn { background: var(--warn-bg); border-color: transparent; color: var(--warn-ink); }
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.25rem; display: grid; gap: 1rem; }
.panel h2 { margin: 0; font-size: 1rem; font-weight: 600; }
.sub-section { display: grid; gap: .6rem; padding-top: .85rem; border-top: 1px solid var(--divider); }
.sub-section h3 { margin: 0; font-size: .92rem; font-weight: 600; }
.hint { margin: 0; font-size: .84rem; color: var(--muted); }
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: .85rem; }
.field { display: grid; gap: .35rem; font-size: .86rem; font-weight: 500; color: var(--ink); }
.field input,
.field select,
.field textarea { min-width: 0; width: 100%; min-height: 2.75rem; padding: .55rem .75rem; border: 1px solid var(--border); border-radius: .55rem; background: var(--surface); color: var(--ink); font: inherit; }
.quote { display: grid; gap: .85rem; padding: 1rem 1.15rem; border: 1px solid var(--border); border-radius: .85rem; background: var(--bg); }
.quote h3 { margin: 0; font-size: .95rem; font-weight: 600; }
.quote dl { margin: 0; display: grid; }
.quote dl > div { display: flex; justify-content: space-between; gap: 1rem; padding-block: .4rem; border-bottom: 1px solid var(--border); font-size: .88rem; }
.quote dd { margin: 0; font-variant-numeric: tabular-nums; white-space: nowrap; }
.quote .row-total { font-weight: 600; border-bottom-width: 2px; }
.quote .row-highlight { font-weight: 600; font-size: .94rem; }
.quote .row-highlight.ok dd { color: var(--ok-ink); }
.alert-box { margin: 0; padding: .7rem .9rem; border-radius: .6rem; font-size: .86rem; font-weight: 500; }
.alert-box.ok { background: var(--ok-bg); color: var(--ok-ink); }
.alert-box.warn { background: var(--warn-bg); color: var(--warn-ink); }
.alert-box.error { background: var(--danger-bg); color: var(--danger-ink); }
.sub-card { display: grid; gap: .5rem; padding: 1rem; border: 1px solid var(--border); border-radius: .85rem; background: var(--bg); }
.sub-card h3 { margin: 0; font-size: .95rem; font-weight: 600; }
.card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; }
.detail-line { margin: 0; font-size: .86rem; font-variant-numeric: tabular-nums; }
.status-pill { display: inline-block; padding: .16rem .6rem; border-radius: 999px; font-size: .75rem; font-weight: 600; }
.status-pill[data-tone='ok'] { background: var(--ok-bg); color: var(--ok-ink); }
.status-pill[data-tone='warn'] { background: var(--warn-bg); color: var(--warn-ink); }
.status-pill[data-tone='muted'] { background: var(--divider); color: var(--muted); }
</style>
