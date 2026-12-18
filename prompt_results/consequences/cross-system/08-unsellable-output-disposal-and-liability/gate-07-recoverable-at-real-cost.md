# Gate 7 - Recoverable at real cost

**Verdict: Partially functional.** Every real unsound state has a reachable paid cure, and none of them turns unsound output into premium value. But one named recovery pointer is wrong, one cure is only reachable through a forced-sale refusal, and two disposal tools charge even when nothing is outstanding.

## Complete trace tuple

| Tuple element | Record |
|---|---|
| Public tool/action and schema | `contain_spill {spillId, dutyKind?}`, `collect_waste {collected}`, `manage_predation action=dispose {herdId, method}`, `husbandry_task task=dispose {herdId, method}`, `dispose_contaminated_eggs {lotId}`, `dispose_expired_finished_good {lotId}`, `activate_pollution_rider {capCents}`, `file_report` (notice), `sample_lot {lotId, programmeId?}`, insurance claim tools. |
| Registration/availability predicate | See gate 1. `dispose_contaminated_eggs` is `M/A/E`; `dispose_expired_finished_good` `M/A/E`; `manage_predation` `M/A/E`; `husbandry_task` in the animal-care group. |
| Handler | `operations.ts`, `predation.ts`, `animal-care.ts`, `species-husbandry.ts`, `value-added-processing.ts`, `manure.ts`, `markets-specialty.ts`. |
| Engine mutation | `chargeWasteDuty` posts the duty; `chooseDisposalMethod` posts 1_800/400/600 and records one disposal; `husbandry_task dispose` posts 5_000 render or 1_500 compost, plus a 15_000 late fine, and retires dead individuals; `disposeContaminatedEggs` posts 2_500 and removes the lot; `disposeExpiredFinishedGood` posts 2_500 plus the lot book value write-off; `activatePollutionRider` posts the 10%-of-cap premium. |
| Scheduler/Night caller | Disposal compounding and waste accrual continue if the cure is not taken; the cures themselves are interactive-phase tools. |
| Persisted state | Care task `dispose`; removed lot; `containedAt`; `pollutionRider`; ledger once keys. |
| Observation/alert | The refusal/notice names the cure; see gate 6. |
| Recovery action | The tools above. |
| Buyer/disposal gate | After a cure the gate re-reads: honey hold expires with the clock, egg lot is gone, milk quarantine is cleared only by `cleanDairyProductSpill`, dead stock is cleared by the paired dispose task. |
| Ledger/NAV settlement | Every cure is a cost (expense debit, cash credit) and, for inventory removal, a book-value write-off through `losses`; no cure credits `crop_sales` or `livestock_sales`. |
| Exact source symbol | `src/farmbench/engine/food-safety.ts#disposeRefusedLot`, `#disposeContaminatedEggs`, `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood`, `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `src/farmbench/engine/care.ts#recordDisposalCareTask`. |
| Evidence class | source-verified. |

## Recovery economics

| Cure | Cash cost | Clears | Residual |
|---|---|---|---|
| `contain_spill` | 45_000 (spill_cleanup) or named duty | Further accrual, marks `containedAt` | Already-posted liability remains |
| `collect_waste` | 4_000 per call | Missed-collection due event | No once key; repeatable charge |
| `manage_predation dispose` | 1_800 render / 400 compost / 600 bury | One carcass (paired task) | Method factors remain on the herd |
| `husbandry_task dispose` | 5_000 render / 1_500 compost (+15_000 late fine) | One carcass and dead individual rows | Charges even with no carcass |
| `dispose_contaminated_eggs` | 2_500 | Egg lot and its block | None |
| `dispose_expired_finished_good` | 2_500 + lot book value | Finished lot and batch | None |
| `activate_pollution_rider` | 10% of cap | Spill liability up to the cap per spill | Cap never consumed |
| `sample_lot` | no cash | Identity evidence only | Does **not** clear grade/hold/quarantine |
| Insurance claim | none | Covered loss to cash | Cap and notice rules apply |

No cure path re-enters a premium outlet: disposal removes inventory, write-off posts to `losses`, and donation stays NAV-neutral. **Source-verified.**

## Gaps

**G-07a (Medium) - shared refusal names a non-cure.** See G-06b / F-08-06.

**G-07b (Low) - disposal charges with nothing outstanding.** `src/farmbench/tools/registry/predation.ts` dispatches `chooseDisposalMethod`, which never checks `uncollectedCarcassCount`, and `animalCareEntries`' `husbandry_task dispose` pays 5_000/1_500 even when `disposalClock` returns `DISPOSAL_ROUTINE` (no deaths). Two different price authorities (1_800/400/600 vs 5_000/1_500) sell the same disposal service. Recorded as F-08-10.

**G-07c (Low) - pollution rider is not depleted.** See gate 9 / F-08-02.
