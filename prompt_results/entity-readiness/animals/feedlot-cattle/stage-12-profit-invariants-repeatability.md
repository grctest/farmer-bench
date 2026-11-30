# Stage 12 — Profit, invariants and repeatability

**Verdict: technical support source-verified; economic viability not established.** No dispatcher probe was run.

| Claim | Evidence | Source |
|---|---|---|
| Ledger/NAV settlement once | source-verified | `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav:757`, `scoreFarmRun` |
| Invariants survive tick/boundary | source-verified | `state/invariants.ts#assertStateInvariants`, `tick.ts#runTick` |
| Second pen repeatable | source-verified | phase/alias/grade persisted fields |
| Guard paths fail safely | source-verified | over-cap pen, broken phase sequence, grass-only grade, withdrawal gates |
| Fixed-seed terminal state / pen profitability | **not re-probed** | no authorized dispatcher run |

Profitability cannot be inferred from the reference or one seed; FF-F5 is a proof gap, not a money mint.

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and repeatability** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `cattlePhaseGainFactor`, `thiConceptionPenalty`, `beefCarcassGrade`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: FF-F5 is a verification limit (no seeded prime-vs-standard cash comparison). Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
