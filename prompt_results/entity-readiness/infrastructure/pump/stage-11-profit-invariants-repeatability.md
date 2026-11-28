# Stage 11 — Profit, invariants and repeatability (pump)

**Intent.** Reconcile a fixed-seed year and a second year: costs vs stock-water/field-access/NAV benefit.

| Item | Current source | Evidence |
|---|---|---|
| Costs | registration 100,000c, repair 15%, inspection free | source-verified |
| Benefits | stock-water supply restoration (`water-operations.ts` 222), field access, NAV restoration | source-verified |
| Multi-year | `infrastructureOverdueDays` carries due/failure stamps across year boundary | source-verified |
| Tick survival | immutable updates, unique notices, coherent derates, invariant validation | source-verified |

**Economic result: Not verifiable.** Source identifies channels and F-07, but no fixed-seed dispatcher run was executed; one seed/reference margin cannot establish entity profitability. Technical support: **Partially functional** (F-01..F-05). **Evidence matrix:** channels [source-verified Pass]; year boundary [source-verified Pass]; invariants [source-verified Pass]; profitability [not probed — Not verifiable].

**Findings:** F-07 (Medium). **Regression:** + two-year path keeps stamps/invariants; - corrupted due/failure/field rejected.
