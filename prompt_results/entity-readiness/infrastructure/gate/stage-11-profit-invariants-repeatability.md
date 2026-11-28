# Stage 11 — Profit, invariants and repeatability (gate)

**Intent.** Reconcile a fixed-seed year and repeat it; costs vs field access/theft/NAV benefit.

| Item | Current source | Evidence |
|---|---|---|
| Costs | registration 100,000c, repair 15% of basis, inspection free | source-verified |
| Benefits | theft-loss reduction (`theftExposureFactor`), field access (`infrastructureBlocksField`), NAV restoration | source-verified |
| Multi-year | `infrastructureOverdueDays` carries due clock/failure stamps across year boundary; `assertInfrastructureState` validates | source-verified |
| Tick survival | immutable updates, unique notice ids, coherent service derates | source-verified |

**Economic result: Not verifiable.** Source identifies cost/benefit channels and F-07, but no fixed-seed dispatcher run was executed; one seed or a generic reference margin would not establish entity profitability. Technical support: **Partially functional** (F-01..F-05). **Evidence matrix:** channels [source-verified Pass]; year boundary [source-verified Pass]; invariants [source-verified Pass]; profitability [not probed — Not verifiable].

**Findings:** F-07 (Medium). **Regression:** + two-year path keeps stamps/invariants; - corrupted due day/failure date/unknown field rejected.
