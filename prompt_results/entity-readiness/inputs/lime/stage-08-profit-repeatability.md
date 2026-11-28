# Stage 08 — Profit, invariants and repeatability (lime)

**Intent.** Reconcile a fixed-seed year's purchase/application cost vs pH quality gain; repeat a second season.

| Item | Current source | Evidence |
|---|---|---|
| Costs | catalog purchase + application posting | source-verified |
| Benefit | pH -> `phQualityFactor` -> yield | source-verified |
| Persistence | soil pH and pending incorporation persist across ticks/year | source-verified |
| Invariants | `assertStateInvariants` | source-verified |

**Economic result: Not verifiable.** No fixed-seed dispatcher run was executed; one seed/reference margin cannot establish entity profitability. Technical support: **Partially functional** (F-L0, F-I4). **Evidence matrix:** channels [source-verified Pass]; persistence [source-verified Pass]; invariants [source-verified Pass]; profitability [not probed — Not verifiable].

**Findings:** F-I5 (Medium). **Regression:** + margin reconciles to ledger, pH/pending credit persist; - negative inventory/cash rejected.
