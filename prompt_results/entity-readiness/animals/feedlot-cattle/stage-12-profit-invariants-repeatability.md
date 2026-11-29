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
