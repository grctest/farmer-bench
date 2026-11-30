# Findings and fixes — compaction and trafficability farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### CT-01 — Medium — Planting and scheduler crop paths check field

**Finding (source-verified).** Planting and scheduler crop paths check field.trafficable with an explicit override, while spray_field validates label/timing/scouting and work-window gates separately; no single shared gate covers every operation. Applies to stage(s) 2.

**Fix.** Introduce a single engine helper (e.g. engine/soil.ts#fieldOperationTrafficabilityGate) called by every field-operation tool and the scheduler, returning a specific code and enabling tool.

**Positive regression scenario (proposed).** An untrafficable field refuses planting, spray and till work orders with the same code and reason.

**Negative regression scenario (proposed).** A trafficable field with trafficOverride:true proceeds through all three with extra wear/fuel.

### CT-02 — Medium — plant_field and planting work orders accept trafficOverride:true with no capability or variance prerequisite; the scheduler applies extra mud …

**Finding (source-verified).** plant_field and planting work orders accept trafficOverride:true with no capability or variance prerequisite; the scheduler applies extra mud wear/fuel but does not refuse severely saturated or frozen ground. Applies to stage(s) 2.

**Fix.** Require a published minimum trafficability threshold or a named variance/document argument before accepting an override, and surface the extra cost in the result.

**Positive regression scenario (proposed).** An override on frozen or severely saturated soil is refused with a specific code and enabling tool.

**Negative regression scenario (proposed).** A marginally wet but trafficable field accepts an override with disclosed extra fuel/wear.

### CT-04 — Low — workWindowForDay/advanceWorkWindowNight/assessWorkWindow exist and manage_work_windows exposes only read and enable cases; no public disable/reset …

**Finding (source-verified).** workWindowForDay/advanceWorkWindowNight/assessWorkWindow exist and manage_work_windows exposes only read and enable cases; no public disable/reset action exists. Applies to stage(s) 6.

**Fix.** Add a disable action to workWindowToolEntries or document that enabling is terminal for the season.

**Positive regression scenario (proposed).** An enabled work window can be disabled and a new window assessed the next day.

**Negative regression scenario (proposed).** Repeated read calls do not change the cached window state.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **CT-03 — tile blowout unwired — resolved (source-verified).** Closed by: engine/agronomy-field-weather.ts:154 calls engine/tile-drainage.ts#applyTileBlowout and emits NOTICE-TILE-BLOWOUT; #repairTileBlowout in tile-drainage.ts.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`, `src/farmbench/engine/soil.ts#runoffForField`. Changed files: `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/tile-drainage.ts`, `src/farmbench/engine/scheduler/index.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
