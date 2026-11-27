# Findings and fixes — milking parlor (6-stall) (`milking_parlor`)

All findings are **source-verified** against current `src/farmbench/**` read during this audit. No runtime probe was authorized; no success claim is made. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc/helper drift.

| ID | Severity | Finding |
|---|---|---|
| parlor-cow | Medium | Parlor collect defaults to one cow and clears per-cow sale blocks |
| dairy-obs | Medium | Dairy-machine state is persisted but absent from `get_machinery_status` |
| odom-drift | Low | Design doc says the 500 km odometer is realism-only; source runs it in every ruleset |
| auction-fee | Low | The 7,500¢ fee is charged on a failed settlement, not when relisting |

## parlor-cow — Medium — Parlor collect defaults to one cow and clears per-cow sale blocks

**Evidence.** `tools/livestock/registry-livestock.ts:940-948` sets `requestedCows = animalIds === undefined ? 1 : distinctIds`. When no `animalIds` are supplied, `:1490-1500` writes `saleBlocked:false` to **every** individual in the herd, regardless of a persisted treatment hold on a cow not in the (empty) selection.

**Impact.** Parlor collect defaults to one cow and clears per-cow sale blocks. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Default `requestedCows` to the count of eligible clean cows, and only write `saleBlocked:false` to cows explicitly identified and passing `saleGateForHerd`; leave all others untouched.

**Positive regression.** Collecting a 40-cow herd without animalIds milks 40 eligible cows and preserves each cow's treatment-derived `saleBlocked`.

**Negative regression.** A treated cow remains `saleBlocked:true` after a herd-wide collect; selecting her explicitly returns `WITHDRAWAL_BLOCKED`.

## dairy-obs — Medium — Dairy-machine state is persisted but absent from `get_machinery_status`

**Evidence.** `buy_machine` stamps `parlorStalls`, `milkCapacityL` and `milkUsedL` (`tools/registry/machinery.ts:1223-1228,1895-1900`); the collect handler persists `parlorSessionCows`, `linerHours` and `bulkTankUsedL` (`tools/livestock/registry-livestock.ts:1101,1452,1477`). The machinery status projection at `tools/registry/machinery.ts:760-855` exposes none of these; only herd-level `tankTempC` is observable (`engine/observe.ts:259-265`). An agent learns fill/session limits only by being rejected (`TANK_FULL`, `PARLOR_BUSY`).

**Impact.** Dairy-machine state is persisted but absent from `get_machinery_status`. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Publish `parlorStalls`, `parlorSessionCows`, `linerHours`, `vacuumKpa`, `milkCapacityL`, `milkUsedL` and `bulkTankUsedL` in the `get_machinery_status` machine map (`tools/registry/machinery.ts:828-855`) and in `buildObservation`.

**Positive regression.** A 1,500 L tank reports `milkUsedL:1500`, `milkCapacityL:2000`, headroom 500 L before the next collect.

**Negative regression.** A tank that never received a collect reports `milkUsedL:0`; a forged fill label is ignored.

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
