# Stage 10 — Observation and alerts

**Gate bottom line:** PASS with two observation gaps

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `get_water_status`, `get_field_status` (`fieldWaterBudget` from `observability.ts:566`), `get_winterisation_status`, `get_drainage_status`.
- **Reachable** — These are read-only and available in every phase.
- **Executed** — `buildObservation` plus `engine/observe-views.ts` publish tile, burst, winterisation and weed state; `fieldWaterBudgetView` reduces persisted rights and events.
- **Effective** — Limit, remaining litres, stage weights, drought cuts, due winterisation and next enabling tools are disclosed.
- **Observable** — The two gaps are WF-04 (bare `null` recommendation) and WF-03 (expired-right completion with no notice).
- **Settled** — Readers post no cash and mutate no water.
- **Repeatable** — The budget view is read-only; helper-liveness claims in the prompt are stale — WF-05.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Status tools disclose water state | `water.ts:103-194; observability.ts:566; observe-views.ts:1618-1633` | source-verified | PASS |
| Budget view is a live read-only reader | `observability.ts:566; water-rights.ts:1417` | source-verified | PASS (previously stale premise) |
| Recommendation can vanish with no reason | `water.ts:135-182` | source-verified | FAIL — WF-04 |
| Expired-right completion emits no notice | `water-rights.ts:1110-1117` | source-verified | FAIL — WF-03 |

## Findings raised in this stage

- **WF-03 (Medium)** — expired-right completion silently no-ops. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-04 (Medium)** — no reason when no source is deliverable. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-05 (Low)** — dead-helper premises are stale. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
