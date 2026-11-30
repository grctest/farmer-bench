# Stage 3 — Weather adjustment — ration-and-FCR farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Night path | Evidence class |
|---|---|---|---|---|
| `manage_livestock action=water`, `manage_water` (fill/test/treat/thaw/repair; troughSpaces, flowLpm, heated), `get_winter_ration` | `tools/registry/foundation.ts`, `tools/livestock/registry-livestock.ts` | `engine/livestock-ration.ts#heatIntakeFactor/#thermalBandsForDay/#sizeWater:410`, `engine/livestock-reserves.ts#waterFreezeFraction` | `engine/livestock-tick-helpers.ts:187`; recovery via `repair_infrastructure_asset` | source-verified |

## Complete trace

Heat-intake and frozen-water effects flow into the herd tick and a `sizeWater` caller exists. The residual gap is the flat `+0.5` trough penalty in `herdDiscipline` (RF-07).

## Findings touching this stage

- **RF-07 (Low, narrowed) — flat trough penalty instead of the `sizeWater` curve.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
