# Stage 08 — Profit, invariants and repeatability (P2O5/K2O)

**Intent.** Reconcile a fixed-seed year's cost vs yield/quality gain including runoff loss; repeat a second season.

| Item | Current source | Evidence |
|---|---|---|
| Costs | catalog purchase + application posting | source-verified |
| Benefit/loss | yield sufficiency + runoff loss | source-verified |
| Persistence | soil pools/inventory persist | source-verified |
| Invariants | `assertStateInvariants` | source-verified |

**Economic result: Not verifiable.** No fixed-seed dispatcher run was executed; one seed/reference margin cannot establish entity profitability. Technical support: **Partially functional** (F-I1, F-I2, F-I4). **Evidence matrix:** channels [source-verified Pass]; persistence [source-verified Pass]; invariants [source-verified Pass]; profitability [not probed — Not verifiable].

**Findings:** F-I5 (Medium). **Regression:** + margin reconciles to ledger; - negative inventory/cash rejected.
