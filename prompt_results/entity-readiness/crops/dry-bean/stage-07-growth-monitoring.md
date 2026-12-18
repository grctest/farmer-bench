# Stage 7 — Growth and monitoring

**Result: fully functional.** Evidence class: source-verified (static).

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | `get_field_status` publishes population, stage, stress, disease and enabling tools. |
| Reachable | pass | Stand state exists after planting; read tool has no hidden unlock. |
| Executed | pass | `advanceCropStandTick` is the live per-day stand authority with real callers. |
| Effective | pass | GDD progresses stage and cumulative quality; `dailyQualityProduct` is stage-gated. |
| Observable/recoverable | pass | Lagging stand, predicted flowering and approaching wet window are visible. |
| Settled/durable | pass | Stand fields persist through tick/year and feed settlement. |
| Repeatable/economical | pass (source) | Deterministic GDD replay under same seed. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `get_field_status`, `get_crop_guide`, `get_observation` | `observability.ts:498,1674`; `observe.ts:4013` | source-verified |
| Registration/availability | read-only `observe` tools, phase `*` | `tools/registry.ts:1054–1088` | source-verified |
| Handler | `field.cropStand` read; stand advanced in completion/zone paths | `observability.ts:641–722`; `crop-zones.ts:821`; `crop-completion.ts:1896` | source-verified |
| Engine mutation | `advanceCropStandTick` advances GDD, stage, quality; `stageForStandGdd` authority | `phenology.ts:700,650,761,782` | source-verified |
| Scheduler/Night caller | daily GDD update via `gddForDay`/weather in tick systems | `phenology.ts:508`; `engine/tick.ts:83–119` | source-verified |
| Persisted state/invariants | `CropStand` persisted and checked each tick | `invariants.ts:127`; `tick.ts:109–117` | source-verified |
| Observation/alert | population, stage, `predictedFloweringDay`, water/N stress, `leafWetnessHours`, `infectionPressure`, `rotationPathogenPressure`, enabling tools | `observability.ts:677–722`; `observe-alerts.ts:1388–1498` | source-verified |
| Ledger/NAV settlement | stand cumulative quality → biological yield → lot value | `observe-views.ts:3092–3115`; `market-sale-paths.ts#settledLotPriceCents:476` | source-verified |
| Exact symbols | `createCropStand`, `gddForDay`, `stageForGdd`, `stageForStandGdd`, `advanceCropStandTick`, `effectiveGddForDay`, `photoperiodFactor`, `dailyQualityProduct`, `predictedFloweringDayFor` | `phenology.ts:442,508,534,650,700,1147,1095,831,22` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Stages planted → emergence → vegetative → flowering → grain_fill (pod fill) → mature | `phenology.ts#stageForGdd:534`, `#stageForStandGdd:650`; dry-bean "pod fill" alias published in `tool-domains.md:29` and `observability.ts#bulletin` | source-verified | pass |
| Stand actually advances day by day | `phenology.ts#advanceCropStandTick:700`, live callers `crop-zones.ts:821` / `crop-completion.ts:1896` | source-verified | pass |
| `advanceStandDayWithClimate` is test-only; `advanceCropStandTick` is live authority | `phenology.ts:1212` vs `:700`; prompt current-implementation note | source-verified | pass (not a finding) |
| `dailyQualityProduct` stage-gated | `phenology.ts:831,782,1051` | source-verified | pass |
| Water/nitrogen stress and disease pressure observable, with next enabling tool | `observability.ts:677–713`; `observe-alerts.ts:1627–1631` | source-verified | pass |

## Findings / resolved
No open findings. The prompt-named `advanceStandDayWithClimate` is confirmed test-only but its live successor covers the loop, so it is not reported.
