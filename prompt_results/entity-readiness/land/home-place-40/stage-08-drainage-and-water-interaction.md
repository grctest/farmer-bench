# Stage 08 — Drainage and water interaction

Entity: **home place 40** (`home_place_40`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Fully functional**. Stage-specific findings: none.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | DEFAULT_TILE_SYSTEM 15m/1.1m/12mm/day/95000c per acre | `engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM` | source-verified | PASS |
| 2 | tileDrainageForSoilWater/drainedWaterloggingFactor (0.55-0.8) live | `engine/tile-drainage.ts; agronomy.ts#1143` | source-verified | PASS |
| 3 | drainageTrafficabilityGain cap 0.25 live | `engine/tile-drainage.ts#drainageTrafficabilityGain` | source-verified | PASS |
| 4 | tileBlowoutProbability and applyTileBlowout/repairTileBlowout at 8% of install | `engine/tile-drainage.ts#tileBlowoutRepairCostCents/#applyTileBlowout/#repairTileBlowout` | source-verified | PASS |
| 5 | drainageNightEffects runs in Night | `engine/automation.ts#154` | source-verified | PASS |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: install_tile (field-work.ts), repair_tile (infrastructure.ts), manage_water_ops.
2. Schema: field_id alias and rate keys; tile system from engine constant.
3. Availability: cash/field prerequisites; outlet/blowout gates.
4. Handler: install_tile writes field.drainage from DEFAULT_TILE_SYSTEM; repair_tile clears blowout.
5. Engine mutation: tile-drainage.ts#installTile/#applyTileBlowout/#repairTileBlowout.
6. Scheduler/Night: automation.ts#154 calls drainageNightEffects; agronomy-field-weather.ts applies blowout.
7. Observation: get_field_status publishes tileInstalled/tileBlowout/tileCondition/outlet state.
8. Ledger/NAV: install and repair post cash once; maintenance costs in drainageNightEffects.
9. Invariants: drainage bounds asserted; no caller-controlled drainage economics.

## Entity-specific notes
buy_land(home_place_40) -> ALREADY_HELD; sell_land -> VALIDATION_ERROR (not owned). home_yard is read by water-rights.ts#parcelSupportsIrrigation; shed/hopper are catalog-only labels.
Drainage loop is live for every parcel with a field.

## Stage findings

- No stage-specific finding beyond the entity-level items in `findings-and-fixes.md`.

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
