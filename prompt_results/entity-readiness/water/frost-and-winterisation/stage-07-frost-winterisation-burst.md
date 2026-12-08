# Stage 7: Frost, winterisation and burst pipe (core loop)

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed. This is the central stage of the entity.

## Evidence matrix

| Sub-mechanism | Public surface / symbol | Registration / caller | Handler / mutation | Persisted state | Settlement / observation | file:line | Evidence |
|---|---|---|---|---|---|---|---|
| Planting frost gate | `frostPlantingGate` | `plant_crop` path registry-work-order-planting.ts:137 | computes gate; `failedStandRisk` stored in order effectData | work order effectData | consumed by crop-completion.ts:926-934 (`frostStandFailed`) | water-rights.ts:1230 | source-verified |
| Frost-protection price | `FROST_PROTECTION_COST_CENTS` = 18,000 | arm tool + advisory outcome | - | - | charged by `armFrostProtection` | water-rights.ts:1290 | source-verified |
| Frost-arm purchase | `armFrostProtection` via `manage_water_ops` | water-operations.ts:322 | charges 18,000; appends `FrostArmRecord`; capacity `MAX_FROST_ARMS_PER_NIGHT = 4` (:74,:366) | `WaterOpsState.frostArms` | `waterOpsAlerts` water-operations.ts:1005 | water-operations.ts:322-414 | source-verified |
| Frost-arm resolution | `advanceWaterOpsNight` | Night caller | resolves due arms against seeded `dailyWeather(...).tMinC`; writes `frostGuardOrdinal`/`frostGuardSurvivalFactor` | field guard fields | `FROST_PROTECTION_RESULT` notice | water-operations.ts:417-490 | source-verified |
| Frost-protection outcome | `frostProtectionOutcome` | advanceWaterOpsNight:446 | lift 0.35 (forecast<=0) else 0.2; survival `min(1,0.5+lift)` = 0.85/0.70; cost 18,000 | - | - | water-rights.ts:1335 | source-verified |
| Guard consumed by agronomy | `frostGuardOrdinal` inline compare | agronomy.ts:1824-1841 | adds `FROST_GUARD_BUFFER_C` and sets frost survival factor for the frost-kill gate | - | `frostKillGate` :1842 | agronomy.ts:1824 | source-verified |
| Canonical guard predicate | `frostGuardActiveOn` | water-operations.ts:434, registry/water-operations.ts:321 | `guardOrdinal === year*365+day-1` | - | - | water-rights.ts:1959 | source-verified |
| Winterisation deadline | `WINTERISATION_DEADLINE_DAY` = 280 | status tools | - | - | `get_winterisation_status`, field status | water-rights.ts:927 | source-verified |
| Winterise tool | `winterise_irrigation` | field-work.ts:475 -> `createWinteriseIrrigationWorkOrder` registry-work-orders.ts:2277 | rejects no system (:2296), ALREADY_WINTERISED (:2328), insufficient funds (:2340); posts 6,000 c utilities/cash once (:2354) | stamps field via `applyWinteriseCompletion` :2411 | status views | registry-work-orders.ts:2277-2427 | source-verified |
| Winterise completion (scheduled) | `applyWinteriseCompletion` | crop-completion.ts:1698 | stamps `winterisedYearIndex`/`winterisedDay` | field | stands Night burst check down | water-rights.ts:1139 | source-verified |
| Night burst check | `burstPipeOutcome` | agronomy-field-weather.ts:253-302 (night phase) | fires when has-system & overdue & coldSnap (`frost \|\| tMinC<0`) | pushes `burstRepairs`, `BURST_PIPE` notice (:293) | - | agronomy-field-weather.ts:262-301 | source-verified |
| Burst stamp + cost marker | `applyBurstToField` + `burstCostPosted:true` | agronomy.ts:2127-2136 (Night sole writer) | sets `burstUntilDay`, `burstCostPosted` | field | - | agronomy.ts:2127 | source-verified |
| Burst billing | `settleAgronomyCharges` | agronomy-charges.ts:11 | posts repairs/cash for the burst total once | ledger | - | agronomy-charges.ts:29-60 | source-verified |
| Irrigation gate | `applyBurstFromField` / `pipeBurstIrrigationGate` | `checkIrrigationFeasibility`:655; settlement | blocks with `PIPE_BURST_ACTIVE`, enablingTool `repair_burst_pipe` | reads `burstUntilDay` | rejection code | water-rights.ts:1093 | source-verified |
| Repair tool | `repair_burst_pipe` | infrastructure.ts:599, phase M/A/E | clears stamp via `clearBurstFromField`; posts repair only if `!burstCostPosted`; else cost-once | clears stamp+marker | `enablingTool: winterise_irrigation` | infrastructure.ts:599-694 | source-verified |
| Window persistence | `burstActive` | absolute-day compare | `absoluteDay(clock) < burstUntilDay` survives year boundary | - | - | water-rights.ts:1035-1043 | source-verified |

## Trace summary
1. A field with an irrigation system (`hasIrrigationSystem`, water-rights.ts:1114) is
   unwinterised past day 280. On a night with `frost || tMinC < 0`, `burstPipeOutcome`
   returns `failed` with `burstUntilDay = now + 21` and cost 65,000.
2. Night is the sole stamp writer (agronomy.ts:2127-2136) and posts the bill once
   (`settleAgronomyCharges`, marker `burstCostPosted`).
3. `checkIrrigationFeasibility` and settlement both refuse irrigation with
   `PIPE_BURST_ACTIVE` until `repair_burst_pipe` clears the stamp.
4. `repair_burst_pipe` is idempotent on cash: a second call sees no stamp
   (`NO_IRRIGATION_NEEDED`) or `burstCostPosted` and clears without recharging.

## Verified strengths
- One shared burst gate for feasibility and settlement (no order/settle mismatch).
- Cost-once across Night posting + repair (burstCostPosted, infrastructure.ts:634-689).
- 21-day window uses absolute day, so it is durable across the year boundary.
- Winterisation stands the burst check down (winterisationStatus.winterised short-circuits
  burstPipeOutcome at water-rights.ts:998).

## Weaknesses (see findings)
- **FW-03 (Low, corrected):** `advanceWaterOpsNight` treats an arm with no `cropId` as a
  protected tender crop (`protectedCropFor`, water-operations.ts:442-443:
  `arm.cropId === undefined || FROST_TENDER_CROPS.includes(arm.cropId)`). `armFrostProtection`
  neither validates the crop against the field's actual stand nor calls
  `frostProtectionEligibility` (water-rights.ts:1316), and `forecastMinC` on the arm is
  advisory only - the Night re-derives temperature from the seed. However, the live tool
  `manage_water_ops action=frost` ignores caller crop labels and validates the field's real
  stand and forecast before arming (tools/registry/water-operations.ts:104-152), so an agent
  cannot arm a bare field through the public surface; the lenient default is engine-level
  defense-in-depth for direct callers or legacy arms.
- **FW-02 (Low):** agronomy.ts:1824-1828 inlines `guardOrdinal === year*365+day-1`
  instead of calling `frostGuardActiveOn`, contradicting that predicate's own contract
  (water-rights.ts:1954-1958 "Agronomy and water passes should both call this").
- **FW-01 (Low):** `frostHarvestGateForField` (water-operations.ts:718) has no live
  caller; only doc comments in weather.ts reference it. The live harvest gate is
  `frostHarvestGate` called directly in registry-work-order-harvest.ts:537,878 and
  registry-work-orders.ts:682.

## Stage verdict: **Partially functional**
Core burst money path is fully functional; the frost-protection engine surface retains a defense-in-depth gap (the public tool validates).
