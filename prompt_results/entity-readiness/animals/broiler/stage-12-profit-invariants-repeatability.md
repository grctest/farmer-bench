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
