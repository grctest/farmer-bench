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
