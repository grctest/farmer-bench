# Stage — Drainage and water interaction — CRP-ready strip 35 — Fully functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| DEFAULT_TILE_SYSTEM 15m/1.1m/12mm/95000¢ | SV | `tile-drainage.ts#DEFAULT_TILE_SYSTEM` | PASS |
| tileDrainageForSoilWater / drainedWaterloggingFactor 0.55–0.8 | SV | `tile-drainage.ts` | PASS |
| drainageTrafficabilityGain cap 0.25; blowout + repair 8% | SV | `tile-drainage.ts#applyTileBlowout/#repairTileBlowout` | PASS |
| drainageNightEffects live | SV | `tile-drainage.ts#drainageNightEffects` | PASS |

## Complete trace

- **Tool**: `install_tile`, `repair_tile_blowout` via registry work orders.
- **Schema**: fieldId, spacing/depth/capacity args admitted; supplier and cash gates are state-derived.
- **Availability**: Requires cash and a tile-drainage installer/contractor; blowout repair is offered when a blowout is persisted.
- **Handler**: `installTile` writes drainage state; `applyTileBlowout`/`repairTileBlowout` mutate persisted water state.
- **Mutation**: Field drainage and soil water persist; failed outlet is visible with `repair_tile_blowout` as enabling tool.
- **Night**: `drainageNightEffects` adjusts soil water in the Night pass; `tileDrainageForSoilWater` runs on flux.
- **State**: FieldState.drainage persists and is included in observation and trafficability reads.
- **Observation**: get_field_status publishes `drainage` and fieldWaterBudget; blowout alerts are disclosed.
- **Ledger**: Tile install posts one capital debit; drainage assessment remains advisory (L-02).

## Open findings for this stage

- `L-02` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `water-rights.ts#parcelSupportsIrrigation / #fieldSetbackDistancesFromFeatures`. No dispatcher probe, live provider, `bun test` or full suite was run.
