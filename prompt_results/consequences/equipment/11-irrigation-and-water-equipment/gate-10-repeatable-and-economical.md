# Gate 10 - Repeatable and economical

A second season must terminate without harness faults; guard paths must fail
safely; support cost must be separate from economic viability. All rows are
**source-verified** unless marked.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | The full water tool set plus `end_day`/year rollover and `sell_spot` |
| Registration/availability predicate | Phase-gated; a right must be renewed after `expiresYearIndex` |
| Handler | `water-rights.ts`, `water-operations.ts`, `infrastructure.ts` |
| Engine mutation | Annual `usedMl` reset, winter stamp year scoping, structure wear, sensor drift |
| Scheduler/Night caller | `tick.ts#runTick`; finance Night; agronomy/water-ops Night |
| Persisted state | All Gate 5 state |
| Observation/alert | Winterisation overdue, infrastructure due/failure, sensor drift |
| Recovery action | Renew right, winterise again, service pivot, repair assets |
| Buyer/disposal gate | Second-season crop sales and asset sales |
| Ledger/NAV settlement | Same posting authorities |
| Exact source symbol | `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS` |
| Evidence class | source-verified |

**Verdict: PARTIAL.** No source-level harness fault was found for a second
season, but the paid frost arm has negative expected value and the pivot is a
large capital gate.

## Economics (published numbers)

- **Pivot capital**: 12,000,000c against 10,000,000c opening cash
  (`equipment.json`, `scenario.ts#STARTING_CASH_CENTS`) - requires financing
  (`buy_machine financed`) or prior profit; 28-day lead; no used or lease
  alternative.
- **Pumping energy**: `irrigationEnergyKwh` at 1.8 kWh/ML / 0.65 efficiency ×
  12c/kWh. A 10 mm pass over 40 acres is 1.62 ML ≈ 4.5 kWh ≈ 54c - negligible
  beside pivot capital.
- **Pivot fuel**: 12 L/h from a 100 L tank; at the 120c/L diesel fallback a
  worked hour is ≈1,440c of fuel, and the 5 L reserve stalls the order after
  ≈8 hours without a refuel.
- **Winterisation vs burst**: 6,000c versus 65,000c + 21 days out of service
  (≈10.8×), so the priced close-out dominates.
- **Pivot service**: 6,000c for +8 uniformity points; from 60% (factor 0.85) to
  68% (factor 0.89) is ≈+4.7% delivered water for the pass.
- **Water-system repair**: condition 70 → 100 costs `max(25,000, 500,000 ×
  30/100) = 150,000c` and raises the structure NAV by the same 150,000c
  (`structureNavBasisCents` on the full-condition basis), so the repair is
  NAV-neutral but removes a supply-failure path.
- **Frost arm**: 18,000c buys a survival factor of at most 0.85, applied as a
  quality multiplier one Night late; on a non-lethal night it lowers thermal
  quality by 15-30%. Negative expected value outside the late stand rescue.
- **Sensor recalibration**: 3,500c reduces drift to 25%; advice error is
  `BASE_MOISTURE_ERROR_MM` 12 mm × noise, and only `schedule_irrigation` reads
  it.

## Repeatability

- Every mutation is guarded: unknown ids return `UNKNOWN_*`; record caps return
  `RECORD_CAP_EXCEEDED`; repeat actions return `ALREADY_CONTAINED` or
  `NO_IRRIGATION_NEEDED`; insufficient cash returns `INSUFFICIENT_FUNDS` /
  `INSUFFICIENT_CASH` with `borrow_operating_line`; dryland winterisation
  returns `NO_IRRIGATION_SYSTEM`.
- Second-season state persists (Gate 5): a prior-year winter stamp no longer
  counts, rights expire after their paid years, structures keep wearing 0.5
  per 30 days, sensor drift keeps accruing, and burst stamps use absolute days.
- No test, lint, typecheck or `lat check` was run in this audit; repeatability
  is source-derived, not runtime-probed.
