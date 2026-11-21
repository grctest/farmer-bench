# Scenario-readiness audit: the compaction-and-trafficability farmer (v3)

Fresh, current-code audit of whether a soil-structure guardian strategy is exposed, reachable, and functional end to end over a 365-day season through the public tool surface. This is a documents-only re-analysis; no source, `lat.md/`, or other folder was modified.

## Scope and method

- Persona: an agent that checks trafficability before field passes, waits out wet spells, reopens fields with drainage, prices compaction relief, and ignores fertility/pests/markets except where trafficability changes them. Home life and succession are out of scope.
- Design intent was read from all non-test `lat.md/*.md` docs and the root `README.md`, with emphasis on `lat.md/crops.md`, `lat.md/land-water.md`, `lat.md/enterprise-economics.md`, `lat.md/weather.md`, `lat.md/tool-domains.md`, and `lat.md/tool-catalog.md`.
- Reality was checked against current source named in section 4 of the prompt and its live callers (line numbers below are from the current tree).
- Probes used fixed seed `1` through `createRun` → `createSession` → `invokeTool` (no live model provider): orientation/window read, `install_tile`, `set_tillage_system`, `start_work_order` + `activate_work_order`, `configure_machine`, `manage_water_ops`, 120- and 365-day advance loops, `scoreFarmRun`, and direct helper calls. Observations are recorded in the stage docs.
- No v1/v2 folder exists for this scenario (prompt 59 is a new prompt). No prior findings are inherited; every NEW finding below is derived from current code and seed-1 probes.

## Bottom line

The structural plumbing is present and much of it mutates state, but the strategy's two signature economics are **not live in a normal run**:

- **Works:** `install_tile` charges cash and writes a drainage record; `manage_water_ops action=outlet` sets a controlled outlet; `set_tillage_system` and no-till refusal of `till` orders are enforced; trafficability is recomputed each tick from soil water/temperature and gates planting/harvest creation and scheduler execution (paused weather orders auto-resume); storm blowouts fire and create repair work orders; work-window read/enable is callable; a full seed-1 year completes and scores.
- **Breaks:** compaction never accrues because `completeWorkOrder` nulls `machineId` before compaction settlement and the wet branch is fed a constant saturation below its 0.85 threshold (CT-01); tile drainage has no yield effect for the same constant-saturation reason, and its trafficability-reopen path is unreachable on seed 1 because soil water peaks at 72% of field capacity (CT-02); work windows are advisory only and spray orders have no trafficability gate (CT-03); the agent cannot see a trafficability reason, texture, or drainage state through `get_field_status` (CT-04); the 90 non-trafficable days in seed 1 are freeze-driven, so the wait-or-go decision is never actually exercised (CT-05).
- Profitability remains out of reach for local fixes: a seed-1 season scores about **-$54k** profit, matching the cross-persona calibration gap that needs external economic data (CT-08, informational).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CT-01 | Critical | NEW | Compaction uplift never reaches field state: completed orders lose `machineId`, and the wet branch uses a constant saturation below 0.85. |
| CT-02 | High | NEW | Drainage yield relief is inert (`drainedWaterloggingFactor` fed static saturation); `dailyTileDrainageMm`/`drainageTrafficabilityGain` are uncalled; tile reopen never triggers on seed 1. |
| CT-03 | High | NEW | Work windows never gate work; spray orders have no trafficability refusal; `FIELD_NOT_TRAFFICABLE` omits `enablingTool`. |
| CT-04 | Medium | NEW | `get_field_status` omits trafficability reason, texture, compaction, and drainage; `soilTrafficabilityReason` has no callers. |
| CT-05 | Medium | NEW | Seed-1 wetness never reaches the 95% field-capacity gate; non-trafficable days are frozen, not wet. |
| CT-06 | Medium | NEW | Tile blowout repair is auto-created but left proposed; no dedicated enabling tool, and the order can end `failed` even after the repair settles. |
| CT-07 | Low | NEW | `installTile` helper is dead (tool duplicates it); work-window enable seeds day-1 flags with the literal `farmbench`, not the run seed. |
| CT-08 | Info | NEW (known external gap) | A 365-day seed-1 year is ~-$54k; no structure strategy can clear a profitability floor without external calibration. |

`Status` is relative to this new scenario folder: all items are NEW here, with no v1/v2 history to mark FIXED.

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Wait-or-go](stage-2-wait-or-go.md)
- [Stage 3 — Drainage assist](stage-3-drainage-assist.md)
- [Stage 4 — Tillage interaction](stage-4-tillage-interaction.md)
- [Stage 5 — Compaction pricing](stage-5-compaction-pricing.md)
- [Stage 6 — Windows](stage-6-windows.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** — the strategy's core mechanic does not change state at all.
- **High** — mechanic mutates some state but does not reach settlement or agent decisions.
- **Medium** — reachable but invisible, mis-signalled, or unreachable in the reference seed.
- **Low** — dead/duplicated code or seed inconsistency with little runtime impact.
- **Info** — known cross-persona gap that requires external data or a product decision.
