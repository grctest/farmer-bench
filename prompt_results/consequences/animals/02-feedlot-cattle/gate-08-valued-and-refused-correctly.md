# Gate 8 — Valued and refused correctly

**Verdict: Partial.**

Live sale, auction, cull, `process_livestock` and `send_to_processing` consume the same
withdrawal/quarantine/safety gate and the same state-derived beef carcass grade. Two bypasses
remain: `rehome_livestock` skips the sale gate (F-01), and the late-sale feed-waste haircut
never fires for feedlot (F-02). The processor slot refusal is emitted by
`processorDeliveryAcceptance` rather than by `withProcessorSlotBooking` (F-07).

| Outlet | Gate consumed | Grade / value source | Evidence |
|---|---|---|---|
| `manage_livestock action=sell` | `liveHeadSaleGateBlock` → `livestockSaleGate` | `cullQuoteForHerd` / state weight + condition | `source-verified` |
| `manage_livestock action=auction` | `livestockSaleGate` + `lotFoodSafetyBlock` + `livestockResidueTest` | `auctionBookValueCentsPerHead` × `gradeMultiplier(deliveryGrade)`; caller `grade`/`avgWeightKg` ignored | `source-verified` |
| `cull_livestock` | `liveHeadSaleGateBlock` | `defaultCullPriceCentsPerHead`; caller price ignored | `source-verified` |
| `process_livestock` | `livestockSaleGate` + feedlot `cullClassForHerd` `NOT_READY` | `beefCarcassGradeForHerd` → lot `grade` and `processingQuality`; caller grade ignored | `source-verified` |
| `send_to_processing` | `livestockSaleGate` + `cullClassForHerd` + `processorDeliveryAcceptance` + slot ledger | `beefCarcassGradeForHerd` → `livestockProductLotAmounts`; caller grade ignored | `source-verified` |
| `sell_product` (`graded-carcass`) | `lotFoodSafetyBlock` + lot settlement guard | persisted lot `grade` → `settledLotPriceCents` | `source-verified` |
| `donate` (product) | `lotConsumptionBlock` / sound-lot check (`UNSOUND_LOT_GRADES`) | unsound/held/untraceable refused | `source-verified` |
| `pledge_collateral` | collateral outlet lot decision → `lotGradeHoldQuarantineBlock` | zero value on held/unsound lot | `source-verified` |
| `rehome_livestock` | **none** (F-01) | write-off of book value | `source-verified` |

## Refusal mechanics (source-verified)

- `livestockSaleGate` order: `CLINICAL_SICK` → `WORKING_ANIMAL_NOT_SALEABLE` → arrival
  `STANDSTILL_BLOCK` → `QUARANTINE_BLOCK` (herd disease or `quarantineUntilDay` or material
  vector) → `CONTROL_ZONE_BLOCK` → standstill/control zones → `WITHDRAWAL_BLOCKED` /
  `WITHDRAWAL_ACTIVE` (via `saleGateForHerd`) → `DEADSTOCK_NOT_SALEABLE` →
  `CERTIFICATE_REQUIRED` → `IMMATURE_BATCH` (broiler only).
- `beefCarcassGrade` ceilings: incomplete ration, `healthPct < 70`, or any `disease` →
  ceiling `standard`; `healthPct < 85` → `select`. Weight ladder: share ≥ 0.95 prime,
  ≥ 0.85 choice, ≥ 0.7 select, else standard.
- `cullClassForHerd('feedlot')` marks `not_ready` when `weight/650 < 0.7` (or > 1.4) or
  `disease !== undefined || healthPct < 60`; both `process_livestock` and
  `send_to_processing` refuse with `NOT_READY`. `auction`/`cull_livestock` do not apply this
  readiness gate (live-sale cull is permitted once the sale gate clears; finding F-06).
- A double-booked processor slot is refused in `processorDeliveryAcceptance`
  (`reasons` includes `'processor capacity booked'`, code `DELIVERY_REJECTED`) before
  `withProcessorSlotBooking` writes the head. `processorCapacityGate` publishes
  `PROCESSOR_CAPACITY_OVERFLOW`; `withProcessorSlotBooking` itself is additive and never
  refuses (F-07).
- `processorSlotLedgerKey({ processorId, yearIndex, day })` is the persisted key; a second
  delivery on the same day reads the booked head via `processorBookedHead` and is refused
  once `booked + requested > dailyCapacityHead`.

## Anti-laundering check

- Caller-supplied grade, health, weight or price keys are ignored and echoed as
  `ignoredArgs` in send_to_processing, process_livestock, cull_livestock and auction.
- A lot's `grade` and `processingQuality` are persisted at processing time, so a label on
  the lot cannot upgrade a docked carcass after the herd is removed.
- A quarantined/withdrawn herd cannot be sold, auctioned, culled, processed or pledged.
- `lotConsumptionBlock` also runs on the donation path with `UNSOUND_LOT_GRADES`
  (`unsound`, `spoiled`, `rotten`, `rotted`, `unsafe`, `rejected`, `condemned`,
  `contaminated`, `cull`), so a condemned grade cannot be donated.
- **Gap:** `rehome_livestock` removes head with no sale-gate call. A withdrawn/quarantined
  feedlot can leave the farm for 500 c/head (F-01).
