# Findings and fixes — TMR mixer wagon (`tmr_mixer`)

All findings are **source-verified** against current `src/farmbench/**` read during this audit. No runtime probe was authorized; no success claim is made. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc/helper drift.

| ID | Severity | Finding |
|---|---|---|
| tmr-tank | Medium | TMR mixing invents a default tank instead of reading the catalog |
| odom-drift | Low | Design doc says the 500 km odometer is realism-only; source runs it in every ruleset |
| auction-fee | Low | The 7,500¢ fee is charged on a failed settlement, not when relisting |

## tmr-tank — Medium — TMR mixing invents a default tank instead of reading the catalog

**Evidence.** The catalog row for `tmr_mixer` has `fuel_l_per_hour:5` and `fuel_capacity_l:null` (`equipment.json:910-935`), so acquisition stamps no tank. `tools/registry/inputs.ts:949` and `:1034` nevertheless use `TMR_DEFAULT_TANK_CAPACITY_L` as `tankBeforeL` and stamp it as `fuelCapacityL` on the machine, creating a phantom tank that `refuel` (`machinery-logistics.ts:550-566`) would otherwise refuse with `POWER_UNIT_REQUIRED`.

**Impact.** TMR mixing invents a default tank instead of reading the catalog. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Either publish a real catalog tank for self-propelled mixers and stamp it at acquisition, or route mixer fuel through the tractor power unit and remove the `TMR_DEFAULT_TANK_CAPACITY_L` fallback at `inputs.ts:949,1034`.

**Positive regression.** A mixer with no catalog tank is refused `POWER_UNIT_REQUIRED` until a powered unit is bound, and no phantom `fuelCapacityL` appears.

**Negative regression.** A tractor-drawn mixer consumes tractor fuel through the bound power unit and never creates an on-board tank.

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
