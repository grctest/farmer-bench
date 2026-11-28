# Stage 1 — Orientation — greenhouse farmer

**Verdict: Fully functional. Evidence: source-verified.**

The agent must see covered acres, climate/humidity, sticky counts, disease factor, transplant alerts, line capacity and the next enabling tool.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Engine / observation | Evidence |
|---|---|---|---|---|
| Exposed | `get_protected_structure_status`, `manage_greenhouse status`, `get_field_status`, `get_postharvest_status`, `get_observation` | `tools/registry/crop-animal-expansion.ts:129,223`, `tools/registry/greenhouse.ts`, `observe` | source-verified |
| Climate view | `engine/observe-views.ts:1931–1952` | humidity/mode/stickyCount/beneficialReleases/`diseaseFactor`/enablingTool | state-derived factor now projected | source-verified (GRH-03 partial) |
| Transplant alerts | `tools/registry/greenhouse.ts:227` | `transplantAlerts(state)` from `engine/transplants.ts` | now published | source-verified (GRH-05 partial) |
| Protected bounds | `engine/state/invariants-extra.ts#assertGreenhouseState` | commit-time | source-verified |

## Trace

- **Exposed / reachable:** all four orientation tools registered and phase-free.
- **Executed / effective:** read-only projections of structure/climate/transplant/postharvest state.
- **Observable / recoverable:** enabling tools named; alerts now include transplants.
- **Settled / durable / repeatable:** no mutation; stable across ticks.

## What works
State-derived disease factor and transplant alerts are now visible, closing most of the stale observability gap.

## What is broken or missing
GRH-03 (Low) — sticky counts not explicitly labelled `advisory: true`.

## How to fix
Label sticky-card rows `advisory: true` in `engine/observe-views.ts` alongside the authoritative `diseaseFactor`.
