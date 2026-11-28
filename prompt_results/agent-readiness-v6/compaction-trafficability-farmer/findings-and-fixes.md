# Findings and fixes — Compaction and trafficability farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every finding cites exact source and gives a fix plus positive and negative regression scenarios. Status is re-derived from current source; `RESOLVED` items were recently fixed and are no longer open.

## CT-01 — [Medium] [OPEN] Trafficability gate is not uniform across field operations

**Current status (source-verified):** Planting and scheduler crop paths check field.trafficable with an explicit override (tools/registry-work-order-planting.ts; engine/scheduler/index.ts), while spray_field validates label/timing/scouting and work-window gates separately (tools/registry/field-work.ts:186). The prompt warns not to assume one shared gate. source-verified.

**Fix (exact file/symbol):** Introduce a single engine helper (e.g. engine/soil.ts#fieldOperationTrafficabilityGate) called by every field-operation tool and the scheduler, returning a specific code and enabling tool; remove duplicate inline checks.

- **Positive regression:** An untrafficable field refuses planting, spray and till work orders with the same code and reason.
- **Negative regression:** A trafficable field with trafficOverride:true proceeds through all three with extra wear/fuel.

## CT-02 — [Medium] [OPEN] trafficOverride is caller-supplied with no state-based severity bound

**Current status (source-verified):** plant_field/planting work orders accept trafficOverride:true with no capability or variance prerequisite (tools/registry/field-work.ts:156; registry-work-order-planting.ts); the scheduler applies extra mud wear/fuel but does not refuse severely saturated or frozen ground. source-verified.

**Fix (exact file/symbol):** In tools/registry-work-order-planting.ts#createPlantingWorkOrder and the scheduler traffic-override path require a published minimum trafficability threshold or a named variance/document argument before accepting an override, and surface the extra cost in the result.

- **Positive regression:** An override on frozen or severely saturated soil is refused with a specific code and enabling tool.
- **Negative regression:** A marginally wet but trafficable field accepts an override with disclosed extra fuel/wear.

## CT-04 — [Low] [OPEN] Work-window enable is terminal with no public reset

**Current status (source-verified):** workWindowForDay/advanceWorkWindowNight/assessWorkWindow exist (engine/work-windows.ts) and manage_work_windows exposes only read and enable (tools/registry/work-windows.ts:35-61); no public disable/reset action exists. source-verified.

**Fix (exact file/symbol):** Add a disable action to workWindowToolEntries or document that enabling is terminal for the season in lat.md/weather.md.

- **Positive regression:** An enabled work window can be disabled and a new window assessed the next day.
- **Negative regression:** Repeated read calls do not change the cached window state.

## Resolved since the prior v6 audit (source-verified)

These findings are recorded for continuity but are **not** open defects; each was verified fixed in current source and must not be carried forward.

### CT-03 — [Low] [RESOLVED] Blowout now produces a dated notice

**Evidence:** Historical finding claimed no field alert flagged a blown tile. Current engine/agronomy-field-weather.ts:154 calls applyTileBlowout and emits NOTICE-TILE-BLOWOUT with field/year/day at :156; repairTileBlowout lives in engine/tile-drainage.ts. source-verified.

**Resolution:** No code fix needed; optionally add enablingTool repair_tile to the notice payload and fieldDecisionProjection.
