# Stage 1 - Orientation

Goal: borrowing headroom, covenant windows, payable wall, auction/lease deadlines, water/infrastructure standing and enabling tools.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_nav_breakdown`, `get_run_config`, `get_land_auctions`, `get_observation` | committed-artifact |
| Reachable | pass | reads phase `'*'` | committed-artifact |
| Executed | pass | obligations aggregate scheduled payables, term loans, premiums, lease rent, wages and property tax into one horizon-sorted wall | committed-artifact |
| Effective | pass | covenant thresholds and review windows derive from persisted lender terms | committed-artifact |
| Observable / recoverable | pass | each obligation names an enabling tool; auction rows publish window code and days until close | committed-artifact |
| Settled / durable | n/a | read-only | - |

## Trace

- Tools: the eight reads.
- Owner symbols: `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`; `src/farmbench/engine/lender.ts#lenderReviewWindowOpen`; `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions`.

## Findings

None.
