# Stage 06 - Planting calendar: right, too early, too late (potato)

**Stage question:** Does the Mar 25-May 5 window, Apr 5-25 optimum, 7.2 C soil gate, day-140 final planting deadline and 0.7 void factor all bind, and does a replant produce a new stand rather than a notice?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `plant_field`. |
| Reachable | Pass | source-verified | Needs seed, delivery, trafficable field. |
| Executed | Pass | source-verified | Planting completion applies stand. |
| Effective | Pass | source-verified | Date, gate and insurance factors enter fitness. |
| Observable & recoverable | Pass | source-verified | Cold-seedbed and late warnings; replant trigger. |
| Settled & durable | Pass | source-verified | Fitness persists on stand. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Window Mar 25-May 5, optimum Apr 5-25 | `potato.json:12-34` | source-verified | confirmed |
| Slopes (early 0.003, late 0.008 /day) | `timing-curves.ts:99-107` `PLANTING_SLOPES.potato` | source-verified | confirmed |
| Calibrated window Apr 5-25 (DOY 95-115) | `timing-curves.ts:395-404` `CALIBRATED_PLANTING_WINDOWS.potato` | source-verified | confirmed |
| 7.2 C gate consumed | `timing-curves.ts#soilTemperatureGate`; `crop-zones.ts:362`; `crop-completion.ts` via `timing.slope.minSoilTempC` | source-verified | confirmed |
| Date yield factor | `timing-curves.ts#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`; `crop-completion.ts:826-831` | source-verified | confirmed |
| Final planting coverage | `timing-curves.ts#finalPlantingCoverage`; `crop-completion.ts:838-843` | source-verified | confirmed |
| `FINAL_PLANTING_VOID_FACTOR = 0.7` | `timing-curves.ts:1034`; applied `crop-completion.ts:838-843` | source-verified | confirmed |
| Day 140 deadline | `timing-curves.ts:963` | source-verified | confirmed |
| Replant trigger | `timing-curves.ts:566-573` `REPLANT_TRIGGERS.potato` (10,560 / 17,600 plants/ac, day 125) | source-verified | confirmed |
| Cold seedbed reduces germination | `crop-completion.ts` `germinationFactor` with `minSoilTempC` | source-verified | confirmed |
| Replant rebinds seed/labour/machine | `registry-work-order-planting.ts#createPlantingWorkOrder` + activation capacity path | source-verified | confirmed (source path; not executed) |

## End-to-end trace

1. **Tool** - `plant_field`.
2. **Schema** - date/seed/field/machine.
3. **Handler** - `createPlantingWorkOrder` -> proposal, `activateOperationWorkOrder` binds.
4. **Engine mutation** - `crop-completion.ts#applyPlantCompletion`, `#applyCropWorkOrderCompletion`.
5. **Scheduler/Night** - order settles in the agronomy pass; crusting/replant alert from `observe-alerts.ts`.
6. **Observation** - warnings `rotation_interval_short`, cold-seedbed notice, replant recommendation.
7. **Ledger/NAV** - seed/labour/machine post.
8. **Invariants** - stand and seed-lot consumption invariants.

## Source-verified specifics

- `finalPlantingCoverage` keeps an internal override parameter but public tools derive coverage from published state; a caller cannot forge a late date into full coverage (`crops.md#Planting timing and weather losses`).
- Potato's late slope (0.008/day) is steeper than its early slope (0.003/day), matching the prompt's "steeper late loss slope".
- A project target of 17,600 pieces/ac comes from 2,200 lb/ac x 8 pieces/lb.

## Gaps

- The 7.2 C gate is documented as rejecting a 7.1 C seedbed, but no runtime probe was run.
- Prevented-planting insurance path was not executed; source shows the same calendar is used.
