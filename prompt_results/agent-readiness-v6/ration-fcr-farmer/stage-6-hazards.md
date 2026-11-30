# Stage 6 — Hazards — ration-and-FCR farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Sale gate | Evidence class |
|---|---|---|---|---|
| `manage_livestock action=feed` with `moldRisk`, `minerals`, `set_mineral_deficiencies` | `tools/livestock/registry-livestock.ts` | `engine/livestock-depth.ts#feedHazard:205-251`, `engine/livestock-health.ts#feedHazardHealthFactor`, `engine/livestock-nutrition.ts#mineralBalancingDose/#assessCopperPoisoning/#applyCopperPoisoning` | `engine/livestock-sale-gate.ts#livestockSaleGate` on every live-animal and product outlet | source-verified |

## Complete trace

Contaminated feed, mineral correction, copper toxicity, treatment records and withdrawal are wired. The only gap is RF-03: the name-based hazard table misses catalog feed SKUs. The prior RF-06 mineral-dosing gap is **FIXED**.

## Findings touching this stage

- **RF-03 (Low) — catalog feed SKUs report `hazardous:false` on the ingredient-name path.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — RF-03 remains open in current source. Current relevant symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
