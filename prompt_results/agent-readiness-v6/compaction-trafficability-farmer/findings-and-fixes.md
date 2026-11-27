# Findings and fixes — Compaction-and-trafficability farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift). Every finding below cites exact source and gives a fix plus positive and negative regression scenarios.

## CT-01 — [Medium] Trafficability gate is not uniform across all field operations

**Current status (source-verified):** planting and scheduler crop paths check field.trafficable with an explicit override (registry-work-order-planting.ts:665, :1362; scheduler/index.ts:827, :1072, :1432), while spray_field (tools/registry/field-work.ts:147-175) validates label/timing/scouting gates and work-window status separately. The prompt warns not to assume one shared gate.

**Fix (exact file/symbol):** Introduce a single engine helper (e.g. engine/soil.ts#fieldOperationTrafficabilityGate) called by every field-operation tool and the scheduler, returning a specific code and enabling tool; remove duplicate inline checks.

- **Positive regression:** An untrafficable field refuses planting, spray and till work orders with the same code and reason.
- **Negative regression:** A trafficable field with trafficOverride:true proceeds through all three with extra wear/fuel.

## CT-02 — [Medium] trafficOverride is caller-supplied and not bounded by an economic or risk check

**Current status (source-verified):** registry-work-order-planting.ts:500/1362 accept trafficOverride===true with no cost or capability prerequisite; scheduler applies extra mud wear/fuel (:2090-2102) but does not refuse an override on severely saturated ground.

**Fix (exact file/symbol):** In tools/registry-work-order-planting.ts#createPlantingWorkOrder and scheduler/index.ts#trafficOverrideFor, require a published minimum trafficability threshold or a named variance/document argument before accepting an override, and surface the extra cost in the result.

- **Positive regression:** An override on frozen or severely saturated soil is refused with a specific code and enabling tool.
- **Negative regression:** A marginally wet but trafficable field accepts an override with disclosed extra fuel/wear.

## CT-03 — [Low] Tile blowout probability is seeded but repair is a separate tool with no overdue notice

**Current status (source-verified):** tileBlowoutProbability/applyTileBlowout live in agronomy-field-weather.ts:154 and repairTileBlowout at infrastructure.ts:922; no work-window or field alert specifically flags a blown tile in the observed alert set for this persona.

**Fix (exact file/symbol):** Add a blowout notice in engine/tile-drainage.ts#applyTileBlowout and an enablingTool repair_tile in engine/observe-alerts.ts#fieldDecisionProjection.

- **Positive regression:** A blown tile produces a NOTICE-TILE-BLOWOUT naming repair_tile on the next observation.
- **Negative regression:** A healthy tile produces no blowout notice.

## CT-04 — [Low] Work-window enable state is cached by default with no explicit public reset

**Current status (source-verified):** workWindowForDay/advanceWorkWindowNight/assessWorkWindow exist (work-windows.ts:50-122) and manage_work_windows exposes read|enable; no public disable/reset action was found in this pass.

**Fix (exact file/symbol):** Add a disable action to workWindowToolEntries or document that enabling is terminal for the season in lat.md/weather.md.

- **Positive regression:** An enabled work window can be disabled and a new window assessed the next day.
- **Negative regression:** Repeated read calls do not change the cached window state.

