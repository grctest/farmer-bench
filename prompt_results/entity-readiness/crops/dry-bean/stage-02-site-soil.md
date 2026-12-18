# Stage 2 — Site and soil: best and worst ground

**Result: fully functional.** Evidence class: source-verified (static).

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | `get_field_status` publishes texture/pH/trafficability/compaction/stone/drainage/rotation pressure. |
| Reachable | pass | Fields and field history are in opening state; no unlocking tool for a soil read. |
| Executed | pass | Soil helpers are called by planting, agronomy and observation paths. |
| Effective | pass | Soil-class multiplier, pH factor and trafficability feed realised yield and work-order gates. |
| Observable/recoverable | pass | `soilTrafficabilityReason`, `stoneLoad`, `compaction`, `limeStatus`, `rotationPathogenPressure`, `sclerotiniaPressure` all published. |
| Settled/durable | pass | Field soil/history persist across tick/year; NAV prices soil quality in `scoring.ts`. |
| Repeatable/economical | pass (source) | Rotation memory persists into the next season. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `get_field_status({field_ids, include_zones})`; `plant_field`/work-order checks consume soil gates | `observability.ts:498–504`; `registry-work-order-planting.ts:886,1840` | source-verified |
| Registration/availability | field-status read-only `observe` tool; planting work order gated by phase/state | `tools/registry.ts:1054–1088` | source-verified |
| Handler | `fields.map(...)` builds soil block; `soilTrafficabilityReason(field.soil)` | `observability.ts:536–639` | source-verified |
| Engine mutation | soil class/pH/compaction/stone feed `soilClassMultiplier`, `phQualityFactor`, `stone penalty` in plant completion | `engine/agronomy.ts:2019`; `engine/soil-grading.ts:267,345`; `crop-completion.ts:1054–1065` | source-verified |
| Scheduler/Night caller | soil water/temperature updated each tick; drainage/denitrification at Night | `engine/soil.ts#dailyDenitrificationLossKgHa:911` | source-verified |
| Persisted state/invariants | `field.soil`, `compaction`, `stoneLoad`, `fieldHistory` survive tick/year; invariants assert soil bounds | `engine/state/invariants.ts:127` | source-verified |
| Observation/alert | `trafficabilityReason`, `soilClass`, `ph`, `stoneLoad`, `compaction`, `limeStatus`, `rotationPathogenPressure`, `sclerotiniaPressure`, per-field rain/hail | `observability.ts:598–711` | source-verified |
| Ledger/NAV settlement | soil quality priced into NAV; drainage assessment/premium are advisory-only and marked `noLedgerPosting: true` | `scoring.ts:405–480`; `observability.ts:616–632` | source-verified |
| Exact symbols | `isTrafficable`, `soilTrafficabilityReason`, `phQualityFactor`, `rotationPathogenPressure`, `ROTATION_INTERVAL_YEARS` | `soil.ts:466,684,754`; `crop-quality.ts:1722,1680` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Warm, well-drained, trafficable ground rewarded; wet/frozen/compacted/stony/shallow penalised | `soil-grading.ts#soilClassMultiplier`; `soil.ts#isTrafficable`; `crop-completion.ts:1021–1065` | source-verified | pass |
| pH outside sufficiency band reduces quality | `soil.ts#phQualityFactor:754`; `agronomy.ts:2019` | source-verified | pass |
| Frost-pocket / per-field rain / hail variation visible before commit | `observability.ts:655–712` (`rainMmLast24h/48h`, `hailDamagePct`, `frostDamagePct`) | source-verified | pass |
| Rotation interval 3 enforced | `crop-quality.ts#ROTATION_INTERVAL_YEARS:1680–1684` (`dry_bean: 3`); `field-history.ts#rotationConsecutivePenalty` | source-verified | pass |
| Sclerotinia pressure rises after sunflower | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1665` (`dry_bean: 'sclerotinia'`), `#rotationPathogenPressure:1722`; `crop-completion-harvest.ts:328–351` | source-verified | pass |
| Soybean/alfalfa/cover predecessor credit and quality bonus | `crop-quality.ts#refinedRotationQualityFactor:675` (+2% legume credit) | source-verified | pass |

## Findings / resolved
No open findings at this stage. The Sclerotinia NAV-consequence lead (prior DB-04) is resolved in `crop-completion-harvest.ts:295–351` (see findings-and-fixes.md).
