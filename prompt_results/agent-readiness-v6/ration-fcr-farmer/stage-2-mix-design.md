# Stage 2 — Mix design — ration-and-FCR farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Cost / gates | Evidence class |
|---|---|---|---|---|
| `order_input`, `mix_tmr` (livestock-gated), `manage_livestock action=feed` (components, rationId, quantityKg, phase, transitionDays, bunkCmPerHead) | `tools/registry/inputs.ts`, `tools/livestock/livestock.ts`, `tools/livestock/registry-livestock.ts` | `engine/livestock-ration.ts#evaluateRation/#TMR_COMPONENTS/#SPECIES_RATIONS` | real lots debited by integer share; `mix_tmr` creates `tmr-ration` from ≥2 feed lots; no standalone public scoring tool | source-verified |

## Complete trace

`evaluateRation` results reach gain through `herdDiscipline`; the separate `manage_water` wrapper is registered. The prior RF-01 lot-debit gap is **FIXED**. No stage-2 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
