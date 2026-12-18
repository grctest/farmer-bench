# Gate 9 - Settled and durable

Evidence class: **source-verified**. Runtime not probed.

## Trace

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `spray_field` (15), `manage_sprayer` (93.1), `repair_machine` (46), `contain_spill` (59), `sell_machine` (45), `pay_payroll` (49.9) |
| Registration/availability predicate | `availableToolsForState` |
| Handler | `createSprayWorkOrder`; sprayer-hygiene entries; repair entries |
| Engine mutation | `applySprayWorkOrder`; `cleanSprayer`; `disposeRinsate`; `repairMachine`; `postLedgerEntry`/`postOnceKeyedLedgerEntry`; `payOrAccrue` |
| Scheduler/Night caller | Scheduler completion (single active -> complete transition); `machinery-system.ts` (calibration waste, fire loss/cleanup, spill cleanup); `finance/compliance-night.ts#inspectionLotteryNight` |
| Persisted state | Ledger postings with once keys; `finance.cashCents`; inventory; machines; compliance violations with `fineCents`; notices |
| Observation/alert | `INSPECTION_FINE`; `MACHINE_FIRE`; `MACHINE_SPILL`; `SPILL_CLEANUP_DEFERRED`; `SPRAYER_UNCALIBRATED` |
| Recovery action | N/A (settlement); unpaid fines stay as obligations |
| Buyer/disposal gate | Crop/machine sale settlement |
| Ledger/NAV settlement | `computeNav`: cash + inventory + machinery resale + structures + livestock + ... - debt - obligations; `forcedLiquidationNav` applies per-bucket haircuts (machinery 0.75) |
| Exact source symbol | `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry` |
| Evidence class | source-verified |

## Posting inventory and once-only evidence

| Posting | Once-key / guard | Source |
|---|---|---|
| Spray product consumption + handling | No ledger once-key; single active->complete transition and zoned-vs-whole-field skip | `scheduler/index.ts` lines 2644-2706; `crop-operations.ts` lines 946-982 |
| Calibration over-apply waste | Notice-id guard (`NOTICE-SPRAY-CALIBRATION-...`) written atomically with the posting | `machinery-system.ts` lines 1277-1311 |
| Cleanout / rinsate / storage | Rinsate id guard; cleanout has no guard | `sprayer-hygiene.ts` |
| Repair | `repairLedgerOnceKey` + `REPAIR_ALREADY_PENDING` | `machinery-repair.ts`; `machinery.ts#machineRepairQuote` |
| Inspection fine | `inspected` flag on the violation, then `payOrAccrue` | `finance/compliance-night.ts` lines 36-108 |
| Machine fire loss / cleanup | `machine-fire-loss:<event>` / `machine-fire-cleanup:<event>` | `machinery-system.ts` lines 1777-1790; `emergency-response.ts#machineFireCleanupOnceKey` |
| Machine spill cleanup | `spill-cleanup:<machine>:<onset>` | `machinery-system.ts` lines 2098-2132 |
| Waste containment duty | Caller `onceKey` supported; `contain_spill` passes none, but the `containedAt` stamp makes a replay `ALREADY_CONTAINED` | `operations.ts` lines 377-380; `waste-system.ts#chargeWasteDuty` |
| Fuel-tank leak | Tank/day once key | `fuel-pricing.ts#postFuelTankLeakCostOnce` |
| Machine sale | One ledger entry per sale call; machine removed so a second call is `UNKNOWN_MACHINE` | `machinery.ts` lines 1520-1604 |
| Dairy product spill cleanup | `dairy-product-spill-cleanup:<source>` | `dairy-operations.ts#cleanDairyProductSpill` |

NAV is recomputed from persisted state, so a posted cost and a condition write
cannot compound: `withRecomputedResale` keeps `resaleValueCents` on the stable
`fullConditionValueCents` basis (`machinery.ts` lines 484-595).

## Reconciliation gaps

- Over-application beyond the booked inventory reservation leaves `remaining`
  litres unconsumed with no cash or payable charge (`crop-operations.ts` lines
  910-942): product use is not fully reconciled.
- `cleanSprayer` charges on every call, so "product use" cash is not once-only
  (F-03-15).
- Spray completion has no explicit ledger once-key; it relies on the scheduler
  state machine being single-shot. Source shows only one completion hook per
  order (the zoned path is skipped when the whole-field path runs), so this is
  sound by construction but not journal-enforced.

**Verdict: Fully functional** for the settlement that exists (all postings are
balanced, NAV is state-derived, year rollover does not reset debt), with the
two reconciliation gaps above carried as findings.
