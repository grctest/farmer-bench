# Findings and fixes — irrigation pivot (installed per field) (`irrigation_pivot`)

All findings are **source-verified** against current `src/farmbench/**` read during this audit. No runtime probe was authorized; no success claim is made. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc/helper drift.

| ID | Severity | Finding |
|---|---|---|
| winter-fee | Medium | Field winterisation charges 6,000¢ and can complete without a pivot |
| odom-drift | Low | Design doc says the 500 km odometer is realism-only; source runs it in every ruleset |
| auction-fee | Low | The 7,500¢ fee is charged on a failed settlement, not when relisting |

## winter-fee — Medium — Field winterisation charges 6,000¢ and can complete without a pivot

**Evidence.** `tools/registry-work-orders.ts:1922-1952` posts `WINTERISATION_COST_CENTS` (6,000¢, `engine/water-rights.ts:656`) directly from the `winterise_irrigation` tool; `:1990-2006` marks the order complete without a machine binding when no `machineId`/`operatorId` is supplied. The prompt's 8,500¢ `MACHINE_LAY_UP_COST_CENTS` path (`engine/machinery-system.ts:1455,1570-1587`) is a different tool (`lay_up_machine`) and does not stamp the pivot's `laidUp` seam. `machine-capability.ts:817-829` would reject a bound non-pivot, but nothing requires a binding.

**Impact.** Field winterisation charges 6,000¢ and can complete without a pivot. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Require a delivered `irrigation_pivot` binding in `createWinteriseIrrigationWorkOrder`, stamp its lay-up seam, and post the published 8,500¢ `MACHINE_LAY_UP_COST_CENTS` through the shared Night/tool lay-up authority; keep the 6,000¢ utility charge only if it is separately documented.

**Positive regression.** Winterising a field with a delivered pivot posts exactly 8,500¢ once and stamps `laidUp:true` on that pivot.

**Negative regression.** A field with no pivot, or one whose pivot is out of service, is rejected with `PREREQUISITE` and no cash moves.

## odom-drift — Low — Design doc says the 500 km odometer is realism-only; source runs it in every ruleset

**Evidence.** `lat.md/machinery-labor.md:15,60` state `applyMachineOdometer` remains `realism_v1`-only. Source `engine/machinery-system.ts:518-522` calls `applyMachineOdometer` at every Night tick and `:1460-1485` has no ruleset gate, so `accumulateMachineOdometerKm` (`engine/machinery.ts:1788-1801`) stamps `odometerKm` under `standard` too.

**Impact.** Design doc says the 500 km odometer is realism-only; source runs it in every ruleset. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Update the two prose lines in `lat.md/machinery-labor.md` to match the live Night pass; no source change is needed because the wider accumulation is what makes the advertised 500 km clock reachable.

**Positive regression.** A `standard` run with 50 field-work hours reports `odometerKm≈500` and `machineServiceOverdue` true.

**Negative regression.** A zero-work season reports no odometer seam and no phantom service notice.

## auction-fee — Low — The 7,500¢ fee is charged on a failed settlement, not when relisting

**Evidence.** The prompt text says `relist_machine_auction` charges 7,500¢. Source `tools/registry/machinery-auction.ts:222-246` posts `AUCTION_RELIST_COST_CENTS` in the `reserve_not_met` branch of `settle_machine_auction`; `relist_machine_auction` (`:369+`) explicitly posts nothing, matching `lat.md/machinery-labor.md:60`. The economic amount is still charged once per failed sale, but at a different action.

**Impact.** The 7,500¢ fee is charged on a failed settlement, not when relisting. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Keep the source behaviour and correct the prompt/design wording; if the prompt is authoritative, move the posting from `:222-246` to the relist handler and add a `feeAlreadyPaid` guard.

**Positive regression.** A reserve-failing auction debits exactly 7,500¢ once and a subsequent `relist_machine_auction` debits 0¢.

**Negative regression.** A successful first auction posts no 7,500¢ charge at any point.
