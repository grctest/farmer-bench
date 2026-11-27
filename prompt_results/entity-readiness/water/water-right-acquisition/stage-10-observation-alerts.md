# Stage 10 — Observation and alerts

**Gate bottom line:** PASS with two observation gaps.

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `get_water_status` (`water.ts:103`), `get_winterisation_status` (`infrastructure.ts:482`), `get_drainage_status` (`infrastructure.ts:818`) and `get_field_status` (`observability.ts:435`) are single phase-`*` entries.
- **Reachable** — All are read-only and available in every phase; `get_field_status` paginates at 25 rows and accepts `field_ids[]`.
- **Executed** — Readers compute from persisted state: rights/remaining litres (`water.ts:183-188`), winterisation (`infrastructure.ts:506-533`), drainage (`infrastructure.ts:850-875`).
- **Effective** — `buildObservation` plus `observe-alerts.ts` publish enabling tools; `weedRiskView` publishes `fieldWaterBudget` via the now-live `fieldWaterBudgetView` (`observability.ts:560`) — WF-05.
- **Observable** — Drought severity, availability factor, flow and cost per ML are visible per source (`water.ts:144-163`); burst and frost alerts name `repair_burst_pipe` / `scout_field`.
- **Settled** — Readers mutate nothing; no ledger interaction.
- **Repeatable** — A null drought recommendation lacks a reason (WF-04); setback breaches cannot be observed because distances are absent (WF-02).

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Right limit and remaining litres disclosed | `tools/registry/water.ts:183-188` | source-verified | PASS |
| Drought cut and tariff disclosed | `tools/registry/water.ts:151-161` | source-verified | PASS (prior gap fixed) |
| Winterisation/burst deadlines and enabling tools | `infrastructure.ts:488-533` | source-verified | PASS |
| fieldWaterBudgetView has a live read caller | `observability.ts:560` | source-verified | PASS (prior claim stale — WF-05) |
| Recommendation null has no reason | `water.ts:176` | source-verified | FAIL — WF-04 |

## Findings raised in this stage

- **WF-04 (Medium)** — A drought with no deliverable catalog source yields a null recommendation with no reason See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-02 (Medium)** — The setback gate is live at order and settlement but its three distance inputs have no producer See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-05 (Low)** — Several documented "dead helper" claims are stale in the current source See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
