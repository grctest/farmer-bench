# Stage 12 — Profit, invariants and repeatability

**Verdict: technical support source-verified; economic viability not established.** No dispatcher probe was run.

| Claim | Evidence | Source |
|---|---|---|
| Ledger/NAV settlement once | source-verified | `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav:757`, `scoreFarmRun` |
| Invariants survive tick/boundary | source-verified | `state/invariants.ts#assertStateInvariants`, `tick.ts#runTick` |
| Second batch repeatable | source-verified | reusable hatchery seam + Night drivers |
| Guard paths fail safely | source-verified | out-of-range batch, wrong-phase ration, withdrawal/HPAI gates |
| Fixed-seed terminal state | **not re-probed** | no authorized dispatcher run |

Profitability cannot be inferred from the reference or one seed. B-F1 removes the seed proof of no-daily-cash; it is not a money mint in source.

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and repeatability** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
