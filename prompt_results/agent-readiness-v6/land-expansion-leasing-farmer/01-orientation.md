# Stage 1 - Orientation

The agent must be able to see borrowing headroom, covenant windows, the payable wall, auction/lease deadlines, water/infrastructure standing and enabling tools.

## Trace

- **Exposed.** `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_nav_breakdown`, `get_run_config`, `get_land_auctions`, `get_observation`, `get_lease_status`, `get_water_status`, `get_infrastructure_status`, `get_power_status`.
- **Reachable.** All are read-only registry entries available in their phases (`*` or M/A/E); they read persisted state without mutation.
- **Executed.** Each projects from engine state: credit rating from applications, borrowing base from `borrowingBaseFromState`, obligations from scheduled items and lease installments, NAV from `computeNav`, auctions from catalog + lot state, water from rights, infrastructure from assets.
- **Effective.** Values move with real state changes (a filed package changes limit/spread; a booked delivery changes the queue). No caller argument sets a number.
- **Observable.** Rejection codes and enabling tools are published (`enablingTool`, `reason`, next steps).
- **Settled.** Read-only; no cash or NAV mutation.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Credit view | `get_credit_status` | finance-credit handler | none | applications, finance | [[src/farmbench/tools/registry/finance-credit.ts]] | source-verified |
| Lender view | `get_lender_status` | lender handler | none | covenants, liens | [[src/farmbench/engine/lender.ts]] | source-verified |
| Obligations | `get_upcoming_obligations` | obligations projection | none | scheduled, leases | [[src/farmbench/engine/finance/obligations-night.ts]] | source-verified |
| NAV | `get_nav_breakdown` | `computeNav` | none | - | [[src/farmbench/engine/scoring.ts#computeNav]] | source-verified |
| Auctions | `get_land_auctions` | land-auctions handler | none | auction lots | [[src/farmbench/tools/registry/land-auctions.ts]] | source-verified |
| Water/infra/power | status tools | respective handlers | none | rights, assets, power | [[src/farmbench/engine/water-rights.ts]], [[src/farmbench/engine/infrastructure-assets.ts]], [[src/farmbench/engine/power-system.ts]] | source-verified |

## Result

**Fully functional.** Discovery covers credit, covenants, obligations, auctions, water, infrastructure and power with enabling tools. Not runtime-probed.
