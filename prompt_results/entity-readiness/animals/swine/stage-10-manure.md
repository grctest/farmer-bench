# Stage 10 — Byproducts and manure (swine, rerun3)

Verified current: 1.5 kg/head/day manure is a persisted stock with nutrients; setback/credit rules and invariants exist. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Manure rate | `animals.json` `swine.daily_manure_kg_per_head:1.5` | source-verified | pass |
| Nutrient content / land return | `engine/manure-management.ts`, `engine/manure-application.ts`, `engine/crop-nutrients.ts` | source-verified | pass |
| Setback / once-only credit | `manure-application.ts` setback gates; `nutrient-recommendations.ts` | source-verified | pass |
| Invariants | `engine/state/invariants.ts#assertStateInvariants`, `state/manure-invariants.ts` | source-verified | pass |

## Full trace

- **Tool/action:** `apply_manure`, `manage_manure` with persisted stock lots.
- **Handler → Night:** manure accrues on herd (`herd.manureKg`), is stocked and applied with setback checks.
- **Ledger/NAV:** manure value in inventory/ledger; crop side receives credited nutrients once.
- **Observation:** nutrient/setback alerts via `buildObservation`.

## Findings / now-fixed

- No current finding. SW-04's pre-purchase setback brief is tracked at stage 2.

## Renewal (current source, 2026-11-30)

**Stage 10 — Byproducts and manure (swine, rerun3)** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `SPECIES_RATIONS`, `BREEDING_WINDOWS`, `livestock-reportable.ts#orderStandstill`, `livestock-sale-gate.ts#livestockSaleGate`, `cullClassForHerd`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
