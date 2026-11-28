# Stage 11 — Profit, invariants and repeatability (generator)

**Intent.** Reconcile a fixed-seed year and a second year: registration/inspection/repair/fuel costs vs avoided outage loss.

| Item | Current source | Evidence |
|---|---|---|
| Costs | registration 100,000c, repair 15%, fuel via `advancePowerNight`/`refuel_generator` | source-verified |
| Benefits | powered automation continuity (`powerAvailable`), failed-asset disables backup, NAV restoration | source-verified |
| Multi-year | `infrastructureOverdueDays` carries due/failure stamps across year boundary | source-verified |
| Tick survival | immutable updates, unique notices, NAV single authority, invariant validation | source-verified |

**Economic result: Not verifiable.** Source identifies cost/benefit channels, F-07 and F-G1, but no fixed-seed dispatcher run was executed (including an outage scenario); one seed/reference margin cannot establish entity profitability. Technical support: **Partially functional** (F-01..F-05, F-G1). **Evidence matrix:** channels [source-verified Pass]; year boundary [source-verified Pass]; invariants [source-verified Pass]; profitability [not probed — Not verifiable].

**Findings:** F-07 (Medium), F-G1 (Medium). **Regression:** + two-year path keeps stamps/invariants and an outage burns 0.05 L/kW-night; - corrupted due/failure rejected by invariant.
