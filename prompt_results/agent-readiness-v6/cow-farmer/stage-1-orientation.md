# Stage 1 — Orientation — cow farmer

**Verdict: Fully functional. Evidence: source-verified.**

The agent must see calving dates, lactation stage, care-due reasons, feed cover, manure standing and the next enabling tool before buying cattle.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Engine / observation | Evidence |
|---|---|---|---|---|
| Exposed | `get_herd_status`, `get_herd_health_status`, `get_advanced_reproduction_status`, `manage_forage status`, `get_profit_levers`, `get_observation` | registered across livestock/observe/forage groups; no duplicates found | `engine/observe-views.ts` + `engine/observe.ts#buildObservation` | source-verified |
| Dairy read | `manage_dairy action=get_dairy_status` | action of `animalCareToolEntries` (`tools/registry/animal-care.ts:1676`), now named in `get_profit_levers` (`livestock/livestock.ts:118`) | tank temp, cooler capacity, dump share, bound machine | source-verified (COW-02 resolved) |
| Advanced repro | `get_advanced_reproduction_status` | registered | `engine/advanced-reproduction.ts` state-derived | source-verified |
| Manure | `get_mmp_status`, `manureStorage status` | distinct registered groups | status includes `syntheticNThresholdEnforcement` (`manure-management.ts:213`) | source-verified |

## Trace

- **Exposed / reachable:** all status tools phase-free; herd existence is the only prerequisite.
- **Executed / effective:** read-only projections of persisted herd, repro, forage and manure state.
- **Observable / recoverable:** care-due notices name enabling tools; critical dairy alert names `manage_dairy action:cool_tank` (`observe-alerts.ts:1259–1260`).
- **Settled / durable / repeatable:** no mutation; stable across ticks.

## What works
The stale discovery gap for dairy reads is closed by explicit profit-lever naming; manure status now discloses its disabled threshold (COW-04 disclosure).

## What is broken or missing
No orientation-stage finding. Manue reads remain split across surfaces (COW-03, stage 6).

## How to fix
See COW-03 for a merged `manureReadiness` block.
