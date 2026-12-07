# Stage 1 — Orientation

The agent should be able to see borrowing headroom, covenant windows, the payable wall, auction/lease deadlines, water/infrastructure standing and enabling tools.

Verdict: **Fully functional** (source-verified surface; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | Read tools registered: `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_nav_breakdown`, `get_run_config`, `get_land_auctions`, `get_observation` in `src/farmbench/tools/registry/finance*.ts`, `land-auctions.ts:123`, `observability.ts`. | source-verified |
| Reachable | Read-only entries with `phase: '*'`/read-only flags. | source-verified |
| Effective | `get_land_auctions` returns auctions/renewals plus recorded outcomes and renegotiations (`land-auctions.ts:123-217`). | source-verified |
| Observable | `buildObservation` aggregates state views (`src/farmbench/engine/observe.ts:2931`). | source-verified |
| Enabling tools | Status payloads include next-tool hints (e.g. `decide_rent_renegotiation`, `land-auctions.ts:698`). | source-verified |

## Trace

- Tool/schema: read-only discovery tools.
- Engine read: `borrowingBaseFromState` (`lender.ts:308`), `computeDetailedNav` (`scoring.ts:1647`), observation builders.
- Ledger/NAV: read-only.
- Evidence class: source-verified; runtime not re-probed.
