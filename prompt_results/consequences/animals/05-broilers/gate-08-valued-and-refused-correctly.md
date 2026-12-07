# Gate 8 — Valued and refused correctly

Verdict: **Partial** (strong grade, one caller seam).

| Trace field | Value |
|---|---|
| Grade authority | `meatChickenGrade` (livestock-processing.ts:891): `processing` if disease/quarantine/welfare<50; `C` if health<70 or weight<0.9×target; `B` if welfare<65 or health<85; else `A`; FCR ≥2.6 → C, ≥2.2 → at most B (:914-926). |
| Processor gate | `processorDeliveryAcceptance` (:964): clinical sickness, quarantine, withdrawal, welfare floor, under/overweight, past slot, capacity booked; returns `priceMultiplier` from welfare curve (:1014-1016). |
| Late sale | `applyLateSaleDiscountCents` 5% (`PROCESSOR_LATE_SALE_DISCOUNT_SHARE`:439) when the gate flags feed waste. |
| Slot booking | `withProcessorSlotBooking` (:227), `processorSlotLedgerKey`; over-capacity refused before head removal (`lat.md/livestock-systems.md:117`). |
| Maturity gate | `BROILER_MIN_MARKET_DAYS` 49 + 90% market weight (:650-665). |
| Caller-label seam | `grade: input.carcassGrade ?? 'A'` (:1022) — the struct accepts a caller `carcassGrade`. |
| Evidence class | **source-verified**. |
