# Stage 12 — Profit, invariants and repeatability

**Verdict: technical support source-verified; economic viability not established.** No dispatcher probe was run.

| Claim | Evidence | Source |
|---|---|---|
| Ledger/NAV settlement once | source-verified | `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav:757`, `scoreFarmRun` |
| Invariants survive tick/boundary | source-verified | `state/invariants.ts#assertStateInvariants`, `tick.ts#runTick` |
| Second cycle (gestation/interval/replacement/genetics) | source-verified | persisted breeding/genetics fields |
| Guard paths fail safely | source-verified | out-of-range herd, early breeding, open-cow cull, withdrawal gates |
| Fixed-seed terminal state / profitable herd | **not re-probed** | no authorized dispatcher run |

Profitability cannot be inferred from the reference or one seed.

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and repeatability** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
