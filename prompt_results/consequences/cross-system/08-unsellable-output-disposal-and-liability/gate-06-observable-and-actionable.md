# Gate 6 - Observable and actionable

**Verdict: Partially functional.** The first status/alert for every real trigger discloses cause, ids and an enabling tool before the deadline passes, except that some enabling tools do not resolve the block and the notice-to-comply has no source at all.

## Complete trace tuple

| Tuple element | Record |
|---|---|
| Public tool/action and schema | Reads: `get_food_safety_status` (observe, phase `*`, read-only, order 2.0), `get_waste_status` (operations 40), `get_spill_status` (41), `manage_predation action=status` (95.4), `get_herd_status`, `get_species_status` (94.8), `get_insurance_status`, `get_non_crop_insurance` (32). |
| Registration/availability predicate | `availableToolsForState`: observe reads are `'*'`; livestock reads are herd-gated or always registered; no tool is hidden when the underlying state exists. |
| Handler | `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool`; `src/farmbench/tools/registry/operations.ts` (waste reads); `src/farmbench/tools/registry/predation.ts` (status action). |
| Engine mutation | None (read-only). |
| Scheduler/Night caller | Notices are written by `advanceWasteNightTick`, `advancePredationNight`, `advanceDisposalCompounding`, `insuranceSettlementNight`, `settlementSweepsNight`. |
| Persisted state | `state.notices`, herd/lot fields read by the tools. |
| Observation/alert | `src/farmbench/engine/observe-views.ts#buildObservationTail` merges the alert fan-in and `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` normalises each notice's tool. Mapping includes `COLLECTION_MISSED -> collect_waste`, `SPILL_PENALTY -> contain_spill`, `NOTICE_FINE -> get_waste_status`, `WASTE_INSPECTION -> get_waste_status`, `DEAD_STOCK_OVERDUE -> manage_predation`, `INSURANCE_CLAIM_BLOCKED/DENIED -> appeal_insurance_denial`, `APIARY_HOLD_COUNTDOWN -> get_apiary_quality` (through the legacy alias). |
| Recovery action | The named enabling tool, plus the disposal tools described in gate 7. |
| Buyer/disposal gate | The reads report exactly the gate inputs (`holdActive`, `holdUntilTick`, `traceable`, `withdrawal.active`, `saleBlock`, `deadlineHoursRemaining`). |
| Ledger/NAV settlement | Notices carry no settlement; they point at the settling tool. |
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#NOTICE_TOOL_BY_CODE`, `src/farmbench/engine/observe-views.ts#buildObservationTail`, `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool`. |
| Evidence class | source-verified. |

## Earliest actionable observation per trigger

| Trigger | Earliest surface | Cause named | Ids | Deadline | Enabling tool resolves? |
|---|---|---|---|---|---|
| Honey withdrawal / hold | `get_food_safety_status` (`apiary.withdrawalActive`, `lots[].holdActive/holdUntilTick`), `APIARY_HOLD_COUNTDOWN` notice, `predation`-style alert | Yes | Colony/lot | Tick countdown | Yes (`honeyTradeBlocked` at outlets) |
| Herd withdrawal | `get_food_safety_status` `herds[].withdrawal` with blocking treatment id and tick countdown; `herdWithdrawalClocks` in herd detail | Yes | Herd/treatment | Ticks remaining | Yes (`manage_livestock action:treat`; sale gate refuses) |
| Unsound grade / quarantine | `lotGradeHoldQuarantineBlock` code returned at the refusing outlet; `get_food_safety_status` lot row | Yes (code) | Lot | None (persistent) | **Partly** - names `sample_lot`, which does not clear grade/quarantine |
| Contaminated eggs | `get_species_status` `contaminatedEggLots`; refusal `UNSOUND_LOT` with `dispose_contaminated_eggs` | Yes | Lot | None | Yes |
| Dead stock | `predationAlerts` `predation:dead-stock:<herd>` with `deadlineHoursRemaining`; `DEAD_STOCK_OVERDUE` notice; observation `disposal` slice with deadline hours | Yes | Herd | 24-72 h | Yes (`manage_predation action=dispose`, `husbandry_task dispose`) |
| Spill | `SPILL_PENALTY` notice with posted cents, threshold and cap; `get_spill_status` reportability | Yes | Spill | Per-tick | Yes (`contain_spill`) |
| Missed collection | `COLLECTION_MISSED` notice with last pickup and due day | Yes | Due ordinal | Due day | Yes (`collect_waste`) |
| Notice to comply | None - no notice is ever created | n/a | n/a | n/a | n/a |
| Insurance notice | `namedDeadlines` `insurance:rma:dec10_cutoff` with `report_crop_loss`; policy deadlines; `INSURANCE_CLAIM_BLOCKED/DENIED` with `appeal_insurance_denial` | Yes | Policy | Dec 10 / 3-day crop notice / 30-day non-crop | Yes |

## Gaps

**G-06a (Medium) - dead-stock alerts are herd-registered.** `predationAlerts` only runs for herds with `herd.predation !== undefined` (`advancePredationNight` and the alert loop skip others), so an unregistered herd gets no `predation:dead-stock` countdown. The observation `disposal` slice in `observe-views.ts` covers all herds, so the information exists, but the alert-layer countdown does not. Folded into F-08-09.

**G-06b (Medium) - recovery pointers do not resolve.** `lotGradeHoldQuarantineBlock` returns `enablingTool: 'sample_lot'` for an unsound grade or quarantine and `'get_food_safety_status'` for a residue hold. `sample_lot` only persists identity evidence (`specialtyIdentity`, field identity); it never clears `grade`, `quarantined`, `hazardAssay`, `lotHoldUntilTick` or `residueTestResult`. The read tool is read-only. The only engine disposal of a refused lot is `src/farmbench/engine/food-safety.ts#disposeRefusedLot`, reachable solely through the forced-sale channel handler. Recorded as F-08-06.

**G-06c (Low) - the waste inspection notice reports a standing hit that nothing applies.** See gate 3 / F-08-03.
