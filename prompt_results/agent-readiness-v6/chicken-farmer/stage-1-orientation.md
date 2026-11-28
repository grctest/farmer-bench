# Stage 1 — Orientation — chicken farmer

**Verdict: Partially functional. Evidence: source-verified.**

The agent must discover the poultry seam, care-due reasons, housing limits and the next enabling tool before buying birds.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Engine / observation | Evidence |
|---|---|---|---|---|
| Exposed | `get_herd_status`, `manage_poultry action=status`, `get_profit_levers`, `get_observation` | registered in livestock/observe/scheduler groups; `manage_poultry` has one provider-visible entry (`tools/registry/poultry.ts`) | herd view from `engine/observe-views.ts`; care-due notices from `engine/species-husbandry.ts#advanceSpeciesChoresNight` | source-verified |
| Reachable | status readouts | phase `*`; no enablement beyond herd ownership | livestock-enabled opening state | source-verified |
| Observable next tool | `poultryAlerts` (`engine/poultry.ts:576+`) | live callers in observation | alerts name `manage_poultry action:set_eggs` / lighting, but not daily-care ownership (CHK-03) | source-verified |
| Registration seam | `herd.poultryCycle` (`engine/poultry.ts:4`) | optional; `register` action creates it | no explicit `registered` flag in status; unregistered flocks silently lose multipliers (CHK-04) | source-verified |

## Trace

- **Exposed:** exactly one `manage_poultry`; `get_profit_levers` and `get_observation` are registered.
- **Reachable:** status tools are phase-free and need no certification.
- **Executed / effective:** read-only; care-due reasons derive from persisted `speciesChores` and `poultryCycle` state.
- **Observable / recoverable:** alerts name enabling tools; the generic router does not name the owning tool for split care actions (CHK-03).
- **Settled / durable / repeatable:** no mutation in this stage; readouts are stable across ticks.

## What works
`get_herd_status` and `manage_poultry status` expose flock state; `poultryAlerts` warns about low photoperiod (`poultry.ts:648–652`) and multi-batch incubator needs (`poultry.ts:602`).

## What is broken or missing
CHK-03 — daily care lives in `manage_livestock`/`animalCare`/`speciesHusbandry`, so a `manage_poultry`-only search misses it. CHK-04 — registration seam (`poultryCycle !== undefined`) is not projected as a status flag.

## How to fix
Add `poultryNextActions[]` to `buildObservation` naming owning tool + action; add `registered` (derived from `poultryCycle`) to `get_herd_status` with `enablingTool: 'manage_poultry action=register'` when false.
