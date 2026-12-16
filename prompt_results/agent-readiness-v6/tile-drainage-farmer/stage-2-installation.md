# Stage 2 - Installation (install_tile)

Verdict: **Partially functional** - caller design is discarded. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `install_tile` registered once in `src/farmbench/tools/registry/field-work.ts:1382`, phase `M/A/E`. |
| Reachable | pass | Requires a field, untilled drainage state, unfrozen ground (`soil.temperatureC > 0`) and cash.
| Executed | pass | Handler calls `src/farmbench/engine/tile-drainage.ts#installTile` and posts `structures`/`cash`.
| Effective | **partial** | The handler hardcodes `const system: TileSystem = DEFAULT_TILE_SYSTEM` (`field-work.ts:1423`) and lists `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition` in `ignoredArgs` (`:1424-1432`). `installTile` validates the system it receives, but the caller's design is never validated against `TILE_DESIGN_BOUNDS` because it is never used. |
| Observable / recoverable | pass | Frozen ground and already-tiled states are specific refusals; insufficient cash names `borrow_operating_line`. |
| Settled / durable | pass | Cost posts once; `field.drainage` persists under `assertDrainageState` (design envelope, trafficability gain 0..0.25).
| Repeatable / economical | pass | Re-install after a sale/reset is supported.

## Trace

- Tool: `install_tile`.
- Engine: `installTile`, `DEFAULT_TILE_SYSTEM`, `TILE_DESIGN_BOUNDS`, `validateTileSystem`, `tileInstallationCostCents`.
- Persisted state: `field.drainage`.
- Ledger/NAV: `structures` debit.
- Exact symbols as above.

## Notes

TD-01/D-02 in findings-and-fixes.md.
