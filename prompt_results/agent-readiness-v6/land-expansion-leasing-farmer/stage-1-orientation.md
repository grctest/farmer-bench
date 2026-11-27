# Stage 1 — Orientation

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_credit_status`/`get_lender_status`/`get_upcoming_obligations`/`project_cash_flow` (`finance.ts`), `get_nav_breakdown` (`observability.ts`), `get_run_config` (`foundation.ts`), `get_land_auctions` (`land-auctions.ts`), `get_observation` (`observe.ts`) — one entry each (source-verified) |
| Reachable | Pass | Read-only tools (source-verified) |
| Executed | Pass | `get_nav_breakdown` calls `computeDetailedNav`; `project_cash_flow` calls `upcomingObligationItems` (source-verified) |
| Effective | Pass | `creditDecision`/`checkLenderCovenants` disclose headroom; `get_observation` publishes capacity/obligations (source-verified) |
| Observable/recoverable | Pass | `project_cash_flow` explicitly discloses `basis:'payables_only'` and that receivables are not modeled (source-verified) |
| Settled/durable | n/a | Read-only stage |
| Repeatable/economical | Pass | Reads derive from current state (source-verified) |

## Trace

`get_nav_breakdown` (`tools/registry/observability.ts`) reports `computeDetailedNav(state)` with holding/forced bases and reconciled buckets; `project_cash_flow` (`tools/registry/finance.ts:859`) subtracts `upcomingObligationItems` due within a bounded 1–365-day horizon and discloses its payables-only basis. `get_land_auctions` reads catalog auction windows (rent/renewal days 250–265, sale days 120–135), all inside the horizon. No runtime probe was run.
