# Stage 1 - Orientation

Verdict: **Fully functional**. The zero-owned-acre premise holds at the canonical opening.

Goal: read run config, lease status, auctions, obligations and NAV, and know how zero-owned acres is reached from the actual opening.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Opening parcels | `buildStartingState` stamps exactly one parcel with `tenure: 'leased'` from the 40-acre starting lease (`src/farmbench/engine/scenario.ts:570-585`); no `tenure: 'owned'` parcel is created | source-verified |
| Catalog | `src/farmbench/catalog/data/parcels.json` marks exactly one parcel `starting_lease: true`; `parseParcelCatalog` requires starting leases to sum to exactly 40 acres (`src/farmbench/catalog/parcels.ts`) | source-verified |
| NAV treatment | `computeDetailedNav` skips parcels whose `tenure !== 'owned'` (`src/farmbench/engine/scoring.ts:1494-1501`), so leased land adds no land asset | source-verified |
| Read tools | `get_run_config`, `get_lease_status` (`src/farmbench/tools/registry/leases.ts:1898`), `get_land_auctions` (`land-auctions.ts:106` class), `get_upcoming_obligations`, `get_nav_breakdown` | source-verified |
| Rent liability | the leased parcel carries `annualRentCents` and a named landlord (`lease-shared.ts#NAMED_LANDLORD_ID`) | source-verified |

## Gate results

All applicable gates pass: the tenant opening is the default (not a variant), and NAV already treats leased land as possession, not ownership.

No findings at this stage.
