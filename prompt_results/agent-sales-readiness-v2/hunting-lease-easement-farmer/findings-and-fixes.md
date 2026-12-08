# Findings and fixes — hunting-lease-easement farmer

Counts: **Critical 0 · High 0 · Medium 2 · Low 1**.

Enhancement pass (source re-verification, no probe): 3 confirmed, 0 corrected, 0 invalidated,
1 new.

---

## F67-1 (Medium) — Full annual payment is booked at enrollment while the term expires at the year boundary

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/land-enterprises.ts:205-246` (full payment at enrollment), `:219` (`expiresYearIndex: clock.yearIndex`), `:302-338` (sweep at next year start).
- **Why it matters:** a field enrolled on day 350 is paid the same annual amount as one enrolled on day 1 but is committed for only a few days before the sweep frees it. Combined with the season being over, this is an economically exploitable "free" payment each year. The payment is not prorated to remaining days.
- **Fix:** prorate the payment to the remaining season (`annualPaymentCents × (365 - day + 1)/365`) at enrollment, or set `expiresYearIndex` to one full year ahead (`yearIndex + 1`) so the commitment matches the payment.
- **Positive regression:** day-1 enrollment pays the full annual amount and is active all year.
- **Negative regression:** a duplicate active enrollment on the same field is still refused (`PRECONDITION_FAILED`).

Re-verified: `land-enterprises.ts:205-246` (payment posted at enrollment),
`:219` (`expiresYearIndex: clock.yearIndex`), `:302-338` (sweep keeps entries only while
`expiresYearIndex >= clock.yearIndex`) (source-verified).

Fix assessment: Valid as written. The annual design bounds the exposure to one annual band
per field per year, which keeps it Medium rather than High.

---

## F67-2 (Medium) — Partial enrollment is not fenced from whole-field planting

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/land-enterprises.ts:247-263` (enterpriseUse only when fully committed); `src/farmbench/tools/registry-work-order-planting.ts:594-604` (whole-field gate checks only `enterpriseUse`); zoned gate `src/farmbench/engine/zone-fanout.ts:40-61`.
- **Why it matters:** with `enrolledAcres < field.acres`, `enterpriseUse` stays undefined, so a whole-field plant order can book crops over the committed acres. Only the zoned path is size-gated. The land enterprise is therefore not truly removing those acres.
- **Fix:** in `createPlantingWorkOrder` (and the harvest equivalent), call `rejectOversizedCroppingOrder(field, requestedAcres, 'plant')` instead of relying on `enterpriseUse`, so partial commitments are enforced on every order shape.
- **Positive regression:** a field with 10 of 40 acres enrolled accepts a 30-acre order and rejects 31.
- **Negative regression:** a fully committed field still rejects any plant order with the `terminate_land_enterprise` hint.

Re-verified: `land-enterprises.ts:247-263` (enterpriseUse only when
`croppingAcresForLandEnterprise <= 0`); `registry-work-order-planting.ts:594-604` (whole-field
gate checks only `enterpriseUse`); `rejectOversizedCroppingOrder` is called only from
`zone-fanout.ts:209`, `:288` (source-verified).

Fix assessment: Valid as written. Note the same gap on the whole-field harvest shape; the
fix should cover both.

---

## F67-3 (Low) — `paymentDueDay` is stored but never used to time the payment

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/land-enterprises.ts:71, 80, 139, 218` (stored), payment posted at enrollment `:229-246`.
- **Why it matters:** the published day-30/60 payment schedule is dead metadata; payment is immediate at enrollment. An agent reading `paymentDueDay` would expect later cash.
- **Fix:** either remove `paymentDueDay` from the record/bands, or defer the cash posting to that day via a scheduled item and a Night settlement.
- **Positive regression:** status and bands report a payment day that matches when cash actually moves.
- **Negative regression:** no double posting if both enrollment and the scheduled payment somehow run.

Re-verified: `land-enterprises.ts:71`, `:80`, `:104` (band publishes `paymentDueDay` and
`paymentAuthority: 'enrollment'`), `:218` (stored), `:229-246` (posted immediately)
(source-verified).

Fix assessment: Valid as written. The band now says `paymentAuthority: 'enrollment'`, so
the honest options are to remove the unused day or make the payment scheduled.

## New findings (enhancement pass)

### NEW-01 - A duty-breach clawback is silently truncated to available cash

- **Severity:** Medium (economically exploitable, bounded by one annual band)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/land-enterprises.ts:492-500` (clawback capped at cash), `:502-530` (duty marked breached regardless)
- **Why it matters:** `clawbackCents = Math.min(cashCents, publishedShare)` and the uncollected remainder is never posted anywhere, while the duty is marked `breached` and the notice claims a clawback. An agent that keeps cash below the amount at Night pays less than the published 20% and the debt is permanently forgiven. This is the same root cause as the systemic cash-capped fine pattern (a shared `payOrAccrue` should own it), so fix it once for every truncating site.
- **Fix:** post what cash can cover and accrue the remainder to `accounts_payable` (or a dedicated obligation), or refuse to resolve the breach until it is paid. Regression: zero cash + a 52,000c breach leaves a 52,000c payable and a notice naming it; full cash leaves no payable; a second Night pass does not re-claw.
- **Regression scenarios:**
  - Positive: zero-cash breach -> cash stays 0, `accounts_payable` grows by the remainder, and the breach is marked once.
  - Negative: a funded farm pays the full 20% in cash with no payable, and a second Night pass posts nothing further.

## Enhancement pass summary

Re-verified against current source on 2026-12-08; no dispatcher probe was run.

| ID | Disposition |
| --- | --- |
| F67-1 | Confirmed (Medium) |
| F67-2 | Confirmed (Medium) |
| F67-3 | Confirmed (Low) |
| NEW-01 | New (Medium) |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new.
