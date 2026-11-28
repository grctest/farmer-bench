# Stage 09 — Drainage interaction

**Gate bottom line:** PASS with a status/settlement slope divergence

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `install_tile` (`field-work.ts:885`) and `manage_water_ops action=outlet|block|unblock` (`tools/registry/water-operations.ts:33`) are single registrations.
- **Reachable** — Installation rejects an already-tiled field or frozen ground; outlet/block require installed tile with `enablingTool: install_tile`.
- **Executed** — `validateTileSystem` / `installTile` (`tile-drainage.ts:93,154`) bound a design and post 95,000¢/acre once.
- **Effective** — `tileDrainageForSoilWater` drains the same field water the right irrigates (live at `agronomy-field-weather.ts:260`); `effectiveDrainageCoefficientMmPerDay` applies blowout ×0.15 and blocked ×0.25 (`tile-drainage.ts:178-196`); `drainageNightEffects:726` posts 250¢/acre tile and 1,200¢/acre waterway maintenance at Night.
- **Observable** — `get_drainage_status` publishes the grid, condition, effective coefficient and `repair_tile`; status hardcodes `slopePct: 2` (`infrastructure.ts:869`) while settlement uses field slope (`agronomy-field-weather.ts:142`) — WF-09.
- **Settled** — Maintenance posts once at Night; a blocked outlet compounds with over-irrigation rather than cancelling.
- **Repeatable** — Blowout is seeded by `stormTileBlowoutProbability` and repaired by `repair_tile`; no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Tile defaults and bounds | `tile-drainage.ts#DEFAULT_TILE_SYSTEM:68 / #TILE_DESIGN_BOUNDS:82` | source-verified | PASS |
| Live soil-water writer | `tile-drainage.ts#tileDrainageForSoilWater:216; agronomy-field-weather.ts:260` | source-verified | PASS |
| Blowout/blocked penalties compound | `tile-drainage.ts:178-196` | source-verified | PASS |
| Status hardcodes slope, settlement uses field slope | `infrastructure.ts:869 vs agronomy-field-weather.ts:142` | source-verified | LOW — WF-09 |

## Findings raised in this stage

- **WF-02 (Medium)** — setback gate has no distance producer. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-09 (Low)** — drainage status uses hardcoded slope. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
