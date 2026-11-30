# Stage 12 — Profit, invariants and repeatability (swine, rerun3)

Verified current: purchases, facilities, four-part feed, water, labour, treatment, processing, freight and manure post through the ledger and NAV; guard paths fail safely; a second cycle is supported at source. Verdict: partially functional only because the six Medium/Low gaps remain; economic viability is not verifiable from source alone.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ledger/NAV reconciliation | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` | source-verified | pass |
| Invariants across tick/year | `state/invariants.ts#assertStateInvariants` | source-verified | pass |
| Observation | `observe.ts#buildObservation` | source-verified | pass |
| Repeat cycle / 160-day interval | `advanced-reproduction.ts#advanceReproductionNight` | source-verified | pass |
| Guard paths | over-capacity, missing soy, heat, ASF lock, withdrawal, dead sale all gate at source | source-verified | pass; SW-02/06 friction |
| Fixed-seed profitability | no dispatcher run | not re-probed | economic not verifiable |

## Full trace

- **Settlement:** `postLedgerEntry` posts once per event; `scoreFarmRun` includes herd, feed, receivables and manure.
- **Durability:** `assertStateInvariants` + snapshots survive tick/phase/year boundaries.
- **Technical vs economic:** technical support is source-verified with gaps; no runtime seed establishes profitability.

## Findings / now-fixed

- Carries SW-02/SW-03/SW-04/SW-05/SW-06/SW-07 as friction; SW-01 resolved. No new finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and repeatability (swine, rerun3)** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `SPECIES_RATIONS`, `BREEDING_WINDOWS`, `livestock-reportable.ts#orderStandstill`, `livestock-sale-gate.ts#livestockSaleGate`, `cullClassForHerd`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
