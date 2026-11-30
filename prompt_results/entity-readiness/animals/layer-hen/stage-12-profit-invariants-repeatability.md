# Stage 12 — Profit, invariants and repeatability

**Verdict: technical support source-verified; economic viability not established.** No dispatcher probe was run, so no seed-specific success or profitability is claimed.

| Claim | Evidence | Source |
|---|---|---|
| Ledger/NAV settlement once | source-verified | `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav:757`, `scoreFarmRun` |
| Invariants survive next tick / boundary | source-verified | `state/invariants.ts#assertStateInvariants`, `tick.ts#runTick` |
| Repeat cycle (molt/season/lifecycle memory) | source-verified | `poultry.ts`, `calibrated-livestock.ts` persisted fields |
| Guard paths fail safely | source-verified | over-cap (`buyLivestock`), withdrawal gate, stale-bedding guard, HPAI order gate |
| Fixed-seed terminal state | **not re-probed** | no authorized dispatcher run |

Profitability cannot be inferred from the scripted reference or one seed (L-F1/L-F2 reduce observability but are not money mints).

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and repeatability** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `poultry.ts#setIncubatorEggs/#advanceLayerProgramNight/#poultryFlockObservation`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
