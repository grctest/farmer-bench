# Verification - tile-drainage-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| `install_tile` hardcodes `DEFAULT_TILE_SYSTEM` and ignores caller design keys | source-verified |
| Tile repair posts to `structures`, not `repairs` | source-verified |
| Blowouts are rolled at Night and queue an unbound construct order | source-verified |
| Outlet block/unblock changes effective drainage and trafficability | source-verified |
| Drainage gain is bounded 0..0.25 by `assertDrainageState` | source-verified |
| A direct `repair_tile` completes the matching order once | source-verified |

## Not proved

- Dispatcher success of install/repair (runtime).
- Workable-day or yield gain from tiling on a seed.
- Profitability of drainage within the horizon.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: install tile, block the outlet for a wet spell, repair a blowout, and compare workable days and yield against an untiled field. Check the ledger accounts for the install and repair entries.
