# Stage 12 — Profit, invariants and repeatability

**Verdict: technical support source-verified; economic viability not established.** No dispatcher probe was run.

| Claim | Evidence | Source |
|---|---|---|
| Ledger/NAV settlement once | source-verified | `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav:757`, `scoreFarmRun` |
| Invariants survive tick/boundary | source-verified | `state/invariants.ts#assertStateInvariants`, `tick.ts#runTick` |
| Second cycle (annual shear/gestation/litter/genetics) | source-verified | persisted `woolLastShearYearIndex`, breeding/genetics fields |
| Guard paths fail safely | source-verified | out-of-range flock, cattle mineral-mix, second shear, toxic withdrawal sale |
| Fixed-seed terminal state / flock profitability | **not re-probed** | no authorized dispatcher run |

Profitability cannot be inferred from the reference or one seed; SH-02 (formerly High) is resolved in source.

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and repeatability** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `SPECIES_RATIONS`, `evaluateRation`, `observe-alerts.ts` copper domain alert, `BREEDING_WINDOWS`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
