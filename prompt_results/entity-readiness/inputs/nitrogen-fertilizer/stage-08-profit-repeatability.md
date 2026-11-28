# Stage 08 — Profit, invariants and repeatability (nitrogen fertilizer)

**Intent.** Reconcile a fixed-seed year's purchase/application cost vs yield/quality gain; repeat a second season.

| Item | Current source | Evidence |
|---|---|---|
| Costs | catalog purchase + application posting | source-verified |
| Benefit | yield/quality via sufficiency | source-verified |
| Persistence | soil pools and inventory persist across ticks/year | source-verified |
| Invariants | `assertStateInvariants` on soil/cash/inventory | source-verified |

**Economic result: Not verifiable.** Source identifies channels but no fixed-seed dispatcher run was executed; one seed/reference margin cannot establish entity profitability. Technical support: **Partially functional** (F-I1..F-I4). **Evidence matrix:** channels [source-verified Pass]; persistence [source-verified Pass]; invariants [source-verified Pass]; profitability [not probed — Not verifiable].

**Findings:** F-I5 (Medium). **Regression:** + margin reconciles to ledger, soil pools persist; - negative inventory/cash rejected by invariants.
