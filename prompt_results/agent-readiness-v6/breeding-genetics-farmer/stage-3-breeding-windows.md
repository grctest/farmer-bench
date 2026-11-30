# Stage 3 — Breeding windows — breeding and genetics farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Night caller | Evidence class |
|---|---|---|---|---|
| `manage_livestock action=breed method=natural\|ai`, `pregnancy_check`, `parturition` | `tools/livestock/registry-livestock-husbandry.ts#breedLivestock` | `engine/livestock-breeding.ts#breedingReady` | `advanceHerdGestation` called Nightly with scheduled birth identity and cross-year safety | source-verified |

## Complete trace

Species windows, rebreeding delay, gestation units, heat/conception rolls, semen/tank costs and Night gestation advancement are state-derived. No stage-3 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`. Historical stage analysis above is retained; no runtime probe was run.
