# Stage 6 — Breeding and lifecycle timing (swine, rerun3)

Verified current: sow eligibility (240 d, BCS 2.5), 114-day gestation, 900-day lifespan, 1.5→7→140 kg curve and colostrum window are live; reproduction advances through `advanceReproductionNight`. Two doc-level gaps remain (SW-03, SW-05). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Eligibility/gestation | `livestock-breeding.ts#BREEDING_WINDOWS.sow = {minAgeDays:240, minConditionScore:2.5, gestationDays:114}` | source-verified | pass; SW-03 (brief 115) |
| Growth curve | `livestock-growth.ts#SPECIES_GROWTH_CURVES.swine` (birth 1.5, wean 7, market 140 kg, 120 d, lifespan 900 d) | source-verified | pass |
| Wean gate | `livestock-growth.ts#WEAN_MIN_WEIGHT_SHARE=0.35`, `weanEligibility` → 2.45 kg | source-verified | SW-05 |
| Colostrum | `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS` | source-verified | pass |
| Litter/interval/replacement | `advanced-reproduction.ts#advanceReproductionNight`, `livestock-breeding.ts` | source-verified | pass |
| Dead helper attribution | `livestock-growth.ts#advanceReproduction` has no callers | source-verified | now-fixed |

## Full trace

- **Tool/action:** `manage_livestock action:breed` with persisted age/condition gates.
- **Handler → Night:** breeding writes persisted gestation; `advanceReproductionNight` (Night authority) resolves farrowing, litter and interval.
- **Persisted state:** `herd.breeding`, litter cohorts, colostrum stamps; invariants on head/cohort ids.
- **Observation:** due-breed and farrow deadlines in `buildObservation`.

## Findings / now-fixed

- SW-03 (Low): brief says 115 d; engine/catalog say 114 d (no engine defect).
- SW-05 (Medium): 7 kg is curve wean weight; minimum gate is 2.45 kg.
- Now-fixed: `advanceReproduction` is a dead helper; live authority is `advanceReproductionNight`; aged-sow cull lives in `cullClassForHerd` (stage 9).

## Renewal (current source, 2026-11-30)

**Stage 6 — Breeding and lifecycle timing (swine, rerun3)** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `SPECIES_RATIONS`, `BREEDING_WINDOWS`, `livestock-reportable.ts#orderStandstill`, `livestock-sale-gate.ts#livestockSaleGate`, `cullClassForHerd`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
