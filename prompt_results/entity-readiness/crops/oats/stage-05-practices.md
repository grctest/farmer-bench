# Stage 05 — Management practices: best and worst

## Scope checked

Prepared seedbed at 2.5 bu/ac with 0.85 final stand, depth/downforce and 340 L/ha
planting operations; scouting-before-spray label/PHI/REI; nurse crop as a real option;
wet/frozen seedbed refusal; calibration/population; no-till refusing `till`; sprayer
calibration; combine settings; mulch/residue credit.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| Seed rate / stand | `plant_field` | planting phases | population band from 2.5 bu/ac; 0.85 stand fraction | stand `populationFactor`, `targetPlantsPerAcre` | `populationWarning` | `catalog/seed-populations.ts#seedPopulationForCrop`, `crop-completion.ts:1050` | source-verified | Pass |
| Depth/downforce/340 L/ha | `plant_field` | planting args | `effectData.planterDepthIn`, `downForcePsi`; catalog FS25 340 L/ha reference | stand depth/downforce | order data | `crop-completion.ts:1140` | source-verified | Pass (reference fields) |
| Wet/frozen seedbed | `plant_field` | planting phases | `soilTrafficabilityReason` blocks frozen/saturated; `COLD_SEEDBED_ZERO_YIELD` | `field.soil` | refusal code + enabling tool | `engine/soil.ts#soilTrafficabilityReason`, `registry-work-order-planting.ts:921` | source-verified | Pass |
| No-till refuses till | `start_work_order`/till | field-work | `applyFieldOperationCompletion` refuses `till` on no-till field | `field.noTill` etc. | warning/refusal | `engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified | Pass |
| Spray compliance | `spray_field` | field work | label register (`CROP_PROTECTION_LABELS`), PHI/REI, wind, buffer, stage cutoff; scouting gate | spray records | compliance readouts | `engine/application-constraints.ts#CROP_PROTECTION_LABELS`, `registry/field-work-resistance.ts#sprayThresholdBlock` | source-verified | Partial — scouting gate skipped for oats (F-03) |
| Nurse crop | `plant_intercrop` | `oats_nurse` | charges cost, persists `field.intercrop`, affects yield via `intercropFactor` and N credit | `field.intercrop`, `forageKgHa` | `intercropAlerts` | `engine/intercropping.ts#INTERCROP_PROFILES`, `plantIntercrop` | source-verified | Pass |
| Mulch/no-till residue | planting/harvest | — | `MULCH_BONUS_CROPS.has('oats')` + `lastMulch*`/`lastTillage*` | `establishmentBonusPct` | harvest/plant data | `engine/timing-curves.ts#MULCH_BONUS_CROPS`, `crop-completion.ts:1000` | source-verified | Pass |
| Combine/header/calibration | `harvest_field` / `configure_machine` | active machine | `checkMachineConfigure`, `COMBINE_SETTING_WINDOWS`, `headerCoversCrop` (`grain_header_20ft.crop_scope` includes oats) | machine config/order settings | refusal/readout | `engine/machinery.ts#checkMachineConfigure`, `COMBINE_SETTING_WINDOWS` | source-verified | Pass |
| Blocked work recoverable | work-order scheduler | — | blocked orders stay queued/return enabling tool; no seed consumption until activation | workOrders | order status | `engine/scheduler/work-orders.ts` | source-verified | Pass (source-level) |

## End-to-end trace

1. **Exposed** — planting, spraying, fertilising, intercropping and work-order tools are
   registered once each.
2. **Reachable** — an agent with seed (2.5 bu/ac), a trafficable fitted seedbed, a
   calibrated planter/combine or a contractor can execute the season.
3. **Executed** — validated orders mutate stand/soil; a no-till field refuses a till
   order; a missed requirement returns `ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED` for
   crops with a pest profile; failed task work stays open for retry.
4. **Effective** — mulch credit reaches the persisted establishment bonus; the nurse
   crop changes persisted field state and yield; a mismatched header or wrong combine
   setting produces loss/dockage.
5. **Observable** — `get_field_status`, `get_crop_guide`, `manage_work_windows` and
   work-order reads publish prerequisites and enabling tools.
6. **Settled/durable** — management state persists across ticks; costs post once per
   order id.
7. **Repeatable** — the intercropping profile and rotation state repeat in year two.

## Assessment

Mostly live. The only material gap is disease/scouting for oats (F-03) and the
advisory harvest window (F-01, stage 08). Seeding/population and nurse-crop practices
change persisted state.
