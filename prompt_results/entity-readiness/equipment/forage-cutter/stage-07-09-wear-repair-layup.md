# Stages 7-9: repair, lay-up/cold start, crop/enterprise interaction

Entity `forage_cutter`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 7 - Repair and parts

`repair_machine` exposes dealer/express/yard paths (`src/farmbench/tools/registry/machinery-repair.ts:43-405`).
`repairDowntimeDays` = 2/4 + parts (0/5/2) - express - yard, floor 1
(`src/farmbench/engine/machinery.ts:994-1022`); express 1.5x (`:977,1025-1037`); yard is
half cash with a stocked parts lot, 4 crew-hours and skill >= 0.5
(`machinery-repair.ts:136-142,205-243,276-301`); a pending repair cannot be re-claimed
(`:86-98`).

| Claim | Evidence | Class |
|---|---|---|
| Downtime arithmetic | machinery.ts:994-1022 | source-verified |
| Express/yard splits | machinery.ts:977,1025-1037; machinery-repair.ts:276-301 | source-verified |
| Pending-repair refusal | machinery-repair.ts:86-98 | source-verified |

Stage result: **fully functional**.

## Stage 8 - Winter lay-up and cold start

`lay_up_machine` posts 8,500c once and stamps protection with explicit non-destructive
codes (`src/farmbench/tools/registry/machinery-logistics.ts:1390-1559`;
`src/farmbench/engine/machinery-system.ts:2318`). Cold-start risk 0.25
(`machinery.ts:1491-1500`); per-night exposure capped at 8% (`:1525-1542`) and applied at
Night (`machinery-system.ts:2534-2611`).

| Claim | Evidence | Class |
|---|---|---|
| Lay-up cost/protection | machinery-logistics.ts:1513-1551 | source-verified |
| Cold-start 0.25, 8% cap | machinery.ts:1491-1542 | source-verified |

**Gap (FC-03).** No six-exposure annual cap (`machinery-system.ts:2574-2582`) and the Night
lay-up is automatic (`:2405`), bypassing the tool request. Stage result:
**mostly functional**.

## Stage 9 - Interaction with the crop and enterprise served

`mow_forage` calls `beginForageCut` (`src/farmbench/engine/forage.ts:1234-1245`); `rake_forage`
raises windrow quality by 2 (`:1253-1265`); baling calls `baleForage` with a quality factor
from `forageBaleQualityFactor` and baler calibration (`:1269-1290`). `terminate_cover`
settles through `applyCoverTermination` and then `terminateIntercrop`
(`src/farmbench/engine/crop-operations.ts:1558-1577`). Cut timing and rain price the lot
through `foragePriceFactor` (1.08 early premium, 0.85 rain haircut) at
`src/farmbench/engine/harvest.ts:570-590`, consumed in `forage.ts:961` and exposed in
observation (`src/farmbench/engine/observe.ts:539-540`).

| Claim | Evidence | Class |
|---|---|---|
| Mow/rake/bale mutate forage state | forage.ts:1234-1325 | source-verified |
| Cover termination settles intercrop | crop-operations.ts:1558-1577 | source-verified |
| Early-cut premium and rain haircut priced | harvest.ts:570-590; forage.ts:961 | source-verified |
| Premium/rain risk observable | observe.ts:539-540 | source-verified |

Out-of-scope crops are refused at activation (stage 3). Stage result: **mostly functional**
(the pricing is live; the storage intake gap is FC-01).
