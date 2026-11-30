# Stage 5 — Straw fate

**Verdict:** Not functional via public dispatcher. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `registry/harvest-logistics.ts#manage_harvest(straw):91-109` | advertised bale/chop/graze | source-verified |
| Reachable | `fate` absent from schema vocabulary | **FAIL**: always `VALIDATION_ERROR` | source-verified |
| Executed | `engine/harvest-logistics.ts#setStrawFate:207-224` | no live public caller | source-verified |
| Effective | `observe-views.ts:1432` only read; `residueKgHaForHarvest` ignores fate | advisory seam if called | source-verified |
| Observable | field status shows fate only if set | source-verified |
| Settled | no posting | source-verified |
| Repeatable | n/a | source-verified |

## Complete trace

The closed validation schema rejects `fate`, so `manage_harvest action=straw` cannot set bale/chop/graze. Even internally, `setStrawFate` writes a field record whose only consumers are observation/status; no residue/nutrient or bale/grazing work-order caller exists. Finding: **V33-03 (High, escalated from Medium)**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`. Historical stage analysis above is retained; no runtime probe was run.
