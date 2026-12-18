# Gate 3 - Progressive and bounded

**Verdict: Partially functional.** Spill liability and disposal compounding are progressive, integer-cent and capped. Notice fines are bounded but unreachable; the waste inspection's standing hit is not applied; the waste dead-stock deadline ignores herd severity.

## Complete trace tuple

| Tuple element | Record |
|---|---|
| Public tool/action and schema | Same tools as gate 2; the progressive paths are Night-owned (`advanceWasteNightTick`, `disposalCompoundingNight`). Night is non-interactive, so the trigger is the persisted state, not a new call. |
| Registration/availability predicate | Night passes run unconditionally when their seam exists: waste requires `extendedSystems.waste`; compounding runs every Night (see gap G-08-08). |
| Handler | `operationsToolEntries` creates the state the Night readers consume. |
| Engine mutation | `wasteNightLiabilityAccrualCents` computes `max(0, min(cap, liability - alreadyPosted))`; `advanceWasteNightTick` persists `alreadyPosted + accrual`; `disposalCompoundCharge` computes `min(30_000, round(1_500 * 1.5^lateDays))` and outbreak probability `min(0.25, 0.03 * lateDays)`; `noticeFineCents` computes `daysLate * 500`. |
| Scheduler/Night caller | `src/farmbench/engine/finance/lending-night.ts#covenantsNight` -> `advanceWasteNightTick`; `src/farmbench/engine/finance-system.ts#createFinanceSystem` -> `disposalCompoundingNight`. |
| Persisted state | `programsState.funds[waste_liability_posted:<spillId>]` (cumulative posted cents, not year-scoped), per-tick application stamps, `disposalCompoundedMovementIds` (`<settlementKey>@<clockOrdinal>`), ledger postings with once keys. |
| Observation/alert | `SPILL_PENALTY` notice reports accrual, posted total, threshold and per-tick cap; `DISPOSAL_COMPOUND` notice; `WASTE_INSPECTION` notice; observation tail carries all. |
| Recovery action | `contain_spill` stops further accrual; timely disposal stops compounding; `activate_pollution_rider` reduces liability. |
| Buyer/disposal gate | Not directly; the liabilities flow to cash/NAV and can trigger bankruptcy through `bankruptcyReason`. |
| Ledger/NAV settlement | `fines` debit / `cash` credit for spill accrual; `payOrAccrue` (`fines`, cash, `accounts_payable`) for compounding; `utilities` debit / `cash` credit for duties; NAV liabilities include `accounts_payable`. |
| Exact source symbol | `src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS`, `#wasteLiabilityStamp`, `#wasteLiabilityPostedKey`, `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`, `#disposalCompoundCharge`, `#DISPOSAL_COMPOUND_CAP_CENTS`. |
| Evidence class | source-verified. |

## Boundedness evidence

| Quantity | Bound | Source |
|---|---|---|
| Spill liability per spill per Night | `min(50_000, pollution liability - already posted)` | `#WASTE_NIGHT_LIABILITY_CAP_CENTS`, `#wasteNightLiabilityAccrualCents` |
| Cumulative spill liability | Full `spillSize * 500` (or less with rider), accrued across Nights | `#wasteLiabilityPostedKey` + `funds[postedKey]` |
| Disposal compounding per herd per Night | `min(30_000, 1_500 * 1.5^late)` | `#DISPOSAL_COMPOUND_CAP_CENTS` |
| Disposal outbreak probability | `min(0.25, 0.03 * lateDays)` | `#DISPOSAL_COMPOUND_OUTBREAK_CAP` |
| Notice fine | `daysLate * 500` | `#NOTICE_TO_COMPLY_DAILY_FINE_CENTS` |
| Waste duty | fixed per-kind table 1_500..350_000 | `DUTY_COST_CENTS` in `waste-system.ts` |

All amounts are rounded integer cents, and each Night posting is once-keyed.

## Gaps

**G-08 (Low) - notice-to-comply fine is bounded but unreachable.** `advanceWasteNightTick` looks for a notice with `code === 'NOTICE_TO_COMPLY'`, but no engine path ever creates one (repository-wide search finds only the reader). A fresh run therefore never accrues `noticeFineCents`. Recorded as finding F-08-04.

**G-08b (Medium) - inspection standing hit is computed and displayed only.** `wasteInspectionOutcome` returns `standingHit: wasteStandingHit(missed.length)` and the notice message prints it, but `advanceWasteNightTick` never changes neighbour standing or reputation. Recorded as F-08-03.

**G-08c (Low) - dead-stock severity is fixed at the midpoint in the waste inspection.** `advanceWasteNightTick` uses `deadStockDeadlineHours(0.5)` (48 h) instead of `deadStockConditionSeverity({healthPct, diseaseSeverity})`, while `predation.ts#deadStockDisposalGate`, `livestock-husbandry.ts#staleDisposalClock` and `observe-views.ts` use the real severity. A sick herd gets the same deadline in the waste path as a healthy one. Recorded as F-08-09.

**G-08d (Low) - only two duty kinds can be marked missed.** The inspection's `missedDuties` is built only from `spill_cleanup` (uncontained spill) and `dead_stock` (overdue carcass). The other nine `WASTE_DUTY_KINDS` are sampled but can never be charged, so a missed collection or an expired chemical never becomes a priced duty through this pass. Recorded as part of F-08-04's family in gate 10.

**G-08e (Low) - the documented `enableDisposalCompounding` opt-in is not read.** `advanceDisposalCompounding` charges on every Night regardless of the flag; the flag is only declared on `ExtendedSystemsState` and validated by `assertAdvancedSystemsState`. Recorded as F-08-08.
