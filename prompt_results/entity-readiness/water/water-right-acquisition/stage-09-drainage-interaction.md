# Stage 09 — Drainage interaction

**Gate bottom line:** PASS with a status/settlement slope divergence.

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `install_tile` (`field-work.ts:885`) and `manage_water_ops action=outlet|block|unblock` (`water-operations.ts:142-203`) are single registrations.
- **Reachable** — Installation rejects an already-tiled field and frozen ground (`field-work.ts:911-924`); `setDrainageOutlet`/`setDrainageBlocked` require installed tile with `enablingTool: install_tile` (`water-operations.ts:548-558,588-598`).
- **Executed** — `installTile` and `validateTileSystem` bound designs (`tile-drainage.ts:82-161`); `install_tile` posts 95,000¢/acre once (`field-work.ts:964-993`).
- **Effective** — `tileDrainageForSoilWater` drains excess soil water (live at `agronomy-field-weather.ts:260`); `effectiveDrainageCoefficientMmPerDay` applies blowout ×0.15 and blocked ×0.25 (`tile-drainage.ts:178-196,216-231`).
- **Effective ( Night )** — `drainageNightEffects` decays condition and publishes 250¢/acre tile plus 1,200¢/acre×fraction waterway maintenance (`tile-drainage.ts:726-763`), posted on day 1 (`automation.ts:206-269`).
- **Observable** — `get_drainage_status` publishes installed grid, condition, effective coefficient, blowout probability and `enablingTool: repair_tile` (`infrastructure.ts:818-879`).
- **Repeatable** — Blowout is seeded via `stormTileBlowoutProbability` and `applyTileBlowout` (`agronomy-field-weather.ts:139-169`); status uses a hardcoded `slopePct: 2` while settlement uses field slope — Low divergence.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Tile defaults and bounds | `tile-drainage.ts#DEFAULT_TILE_SYSTEM:68 / #TILE_DESIGN_BOUNDS:82` | source-verified | PASS |
| Live soil-water writer | `tile-drainage.ts#tileDrainageForSoilWater:216; agronomy-field-weather.ts:260` | source-verified | PASS |
| Blowout/blocked penalties compound | `tile-drainage.ts:184-195` | source-verified | PASS |
| Annual maintenance posted at Night | `tile-drainage.ts:644-655,744-752; automation.ts:233-269` | source-verified | PASS |
| Status uses slope 2, settlement uses field slope | `infrastructure.ts:869 vs agronomy-field-weather.ts:142` | source-verified | LOW divergence |

## Findings raised in this stage

- **WF-02 (Medium)** — The setback gate is live at order and settlement but its three distance inputs have no producer See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
