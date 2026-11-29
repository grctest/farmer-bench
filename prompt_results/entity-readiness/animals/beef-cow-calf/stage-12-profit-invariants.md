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
