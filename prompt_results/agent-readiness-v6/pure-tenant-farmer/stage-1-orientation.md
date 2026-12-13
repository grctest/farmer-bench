# Stage 1 - Orientation

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `get_run_config`, `get_lease_status`, `get_land_auctions`,
`get_upcoming_obligations`, `get_nav_breakdown`.

## Evidence matrix

| Gate | Result | Tool | Registration | Readout | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `get_run_config` | one entry, read-only | ruleset, spatial, detail, active config | `src/farmbench/tools/registry/foundation.ts:205` | source-verified |
| Exposed | Pass | `get_lease_status` | one entry | lease agreements, parcels, notice/renewal days, installments | `tools/registry/leases.ts:1912` | source-verified |
| Exposed | Pass | `get_land_auctions` | one entry | auction listings and windows | `tools/registry/land-auctions.ts:132` | source-verified |
| Exposed | Pass | `get_upcoming_obligations` | one entry | rent, loan, premium, payroll, program items with overdue flags | `tools/registry/finance.ts:1010`; `engine/finance/obligations-night.ts:67-290` | source-verified |
| Exposed | Pass | `get_nav_breakdown` | one entry | land (owned only), structures, inventory, livestock, liabilities | `tools/registry/observability.ts:1452`; `engine/scoring.ts#computeDetailedNav` | source-verified |
| Reachability of zero-owned | Pass | the standard opening is already a tenant farm | `buildStartingState` creates exactly one `leased` parcel from the catalog `starting_lease` row and no owned parcel | `src/farmbench/engine/scenario.ts:547-587` | source-verified |
| Reachability of zero-owned | Pass | if an owned parcel is ever held, `sell_land` sells it at an engine quote, pays off mortgages, removes the parcel and its fields | `tools/registry/leases.ts:1062-1310` | source-verified |
| Effective | Pass | leased land is not valued as owned in NAV: `landMarketValueCents` skips non-owned parcels | `src/farmbench/engine/scoring.ts:1524-1534` | source-verified |
| Effective | Pass | remaining fixed rent is a visible liability line from the same helper as the obligations total | `scoring.ts:1541-1565`; `lease-engine.ts#remainingContractedLeaseRentCents` (457-475) | source-verified |
| Observable | Pass | obligations report marks overdue items and names enabling tools where one exists | `obligations-night.ts:75-180` | source-verified |

## Notes

- No "tenant opening" has to be constructed: the canonical opening is a
  lease-only farm with one catalog parcel and one plantable field. The persona
  starts there directly, and must not buy land.
- `bid_on_land_auction` serves both land-sale lots and rent/renewal lots; a
  tenant uses it only for the rent/renewal kind. `lease_pasture` and
  `create_lease` are the direct acquisition paths.
