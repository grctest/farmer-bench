# Stage 5 — Growth — ration-and-FCR farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Caller check | Evidence class |
|---|---|---|---|---|
| `manage_livestock action=growth_curve` | `tools/livestock/registry-livestock.ts` | `engine/calibrated-livestock.ts#feedForGainKg:26-52`, `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES:63-76` | feed-for-gain, phase gain, heat and condition affect `herdDiscipline`/`advanceHerdForTick`; `gainPerKgFeed` has no readout caller | source-verified |

## Complete trace

Persisted weight/condition/reserve changes are driven by the tick. Two gaps: FCR is invisible (RF-04) and species keys diverge between the growth and calibrated tables (RF-05).

## Findings touching this stage

- **RF-04 (Low) — no live FCR caller.**
- **RF-05 (Low) — species key divergence between growth and calibrated tables.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — RF-04, RF-05 remain open in current source. Current relevant symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
