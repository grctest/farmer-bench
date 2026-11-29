# Findings and fixes — Compaction and trafficability farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every open finding carries an exact file/symbol fix plus a positive and negative regression scenario.

Status re-derived from current source on 2026-11-29. RESOLVED items no longer reproduce and are not carried forward. Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Open findings

| ID | Sev | Stage(s) | Current-source finding | Source path / symbol | Fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| CT-01 | Medium | 2 | Planting and scheduler crop paths check field.trafficable with an explicit override, while spray_field validates label/timing/scouting and work-window gates separately; no single shared gate covers every operation. | tools/registry-work-order-planting.ts (:495 and :665); engine/scheduler/index.ts (:832/:1085/:1445/:1503 trafficOverrideFor); tools/registry/field-work.ts (:153-157, spray at :218) | Introduce a single engine helper (e.g. engine/soil.ts#fieldOperationTrafficabilityGate) called by every field-operation tool and the scheduler, returning a specific code and enabling tool. | An untrafficable field refuses planting, spray and till work orders with the same code and reason. | A trafficable field with trafficOverride:true proceeds through all three with extra wear/fuel. |
| CT-02 | Medium | 2 | plant_field and planting work orders accept trafficOverride:true with no capability or variance prerequisite; the scheduler applies extra mud wear/fuel but does not refuse severely saturated or frozen ground. | tools/registry/field-work.ts#plant_field (:188); tools/registry-work-order-planting.ts (:495); engine/scheduler/index.ts#trafficOverrideFor (:593) | Require a published minimum trafficability threshold or a named variance/document argument before accepting an override, and surface the extra cost in the result. | An override on frozen or severely saturated soil is refused with a specific code and enabling tool. | A marginally wet but trafficable field accepts an override with disclosed extra fuel/wear. |
| CT-04 | Low | 6 | workWindowForDay/advanceWorkWindowNight/assessWorkWindow exist and manage_work_windows exposes only read and enable cases; no public disable/reset action exists. | engine/work-windows.ts#workWindowForDay#advanceWorkWindowNight#assessWorkWindow; tools/registry/work-windows.ts#workWindowToolEntries (:36/:42 read/enable only) | Add a disable action to workWindowToolEntries or document that enabling is terminal for the season. | An enabled work window can be disabled and a new window assessed the next day. | Repeated read calls do not change the cached window state. |

## Now resolved since the prior v6 audit (source-verified, not open)

| ID | Prior sev | Current-source observation | Evidence class |
|---|---|---|---|
| CT-03 | Low | agronomy-field-weather.ts:154 calls applyTileBlowout and emits NOTICE-TILE-BLOWOUT with field/year/day at :156; repairTileBlowout lives in tile-drainage.ts. | source-verified |

Continuity: each resolved item was re-read this session and removed from the open set rather than silently dropped.
