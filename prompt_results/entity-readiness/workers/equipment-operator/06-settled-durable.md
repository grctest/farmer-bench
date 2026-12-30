# Gate — Settled and durable

**Verdict: partial (source-verified; not runtime-proven).** Cash, wages, comp and inventory post through the ledger once per settlement, state fields persist across ticks, and the invariant set covers worker shape. Two gaps: the wage band is not invariant-checked (OPE-08) and no fixed-seed 365-day run was executed to prove durability across the year boundary.

## Evidence matrix

| Criterion | Evidence | Class | Result |
|---|---|---|---|
| Post once | `settleWorkerPay` accrues to `wagesPayableCents`; `pay_payroll` clears `payAccruedCents` and rejects a second payout | source-verified | Pass |
| Ledger/NAV | `postLedgerEntry` lines for labor, insurance; `scoreFarmRun` consumes cash/liabilities | source-verified | Pass |
| Invariants | `assertStateInvariants` → `assertLabourWorkers` (skill, shift, fatigue, wage integer); worker-seam bounds | source-verified | Partial (OPE-08: no wage band) |
| Snapshots / year boundary | state is plain serializable; worker fields survive snapshots by construction | source-verified | Not runtime-proven |
| Scoring includes assets/liabilities | `scoreFarmRun` includes cash and payable; operator wage liabilities computed from state | source-verified | Pass (source) |

## Links

- [Stage 6](06-payroll-morale-retention.md) · [Stage 12](12-economics-invariants-repeatability.md) · [OPE-08](findings-and-fixes.md)

