# Stage 1: Identity and prerequisite

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

**Claim tested.** The outlet action requires a real tile system; an unknown field id or a caller-supplied drainage coefficient cannot forge the prerequisite.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `install_tile` registered once in `TOOL_REGISTRY` via `fieldWorkToolEntries` (`src/farmbench/tools/registry.ts#orderedTools`); no shadow tile tool. |
| Reachable | PASS | `install_tile` has `phase: 'M/A/E'` and no `prerequisite`/`available` gate, so `availableToolsForState` admits it from the opening. |
| Executed | PASS | `src/farmbench/tools/registry/field-work.ts#install_tile` → `src/farmbench/engine/tile-drainage.ts#installTile` writes `tileInstalled: true` and a validated `TileSystem`. |
| Effective | PASS | Installed field feeds `effectiveDrainageCoefficientMmPerDay` and `tileDrainageForSoilWater` on the next tick (see stage 4). |
| Observable and recoverable | PASS | `get_drainage_status` (`src/farmbench/tools/registry/infrastructure.ts`) and `get_drainage_risk` (`src/farmbench/tools/registry/observability.ts`) project `tileInstalled`; refusals name `install_tile` and `borrow_operating_line`. |
| Settled and durable | PASS | `install_tile` posts a `structures`/`cash` ledger pair via `tileInstallationCostCents`; `field.drainage` persists in state and `assertDrainageState` validates it. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed; a second install on the same field is refused (`field is already tiled`). |

## Complete trace

| Element | Source symbol / value | Evidence class |
|---|---|---|
| Public tool | `install_tile` (`src/farmbench/tools/registry/field-work.ts`, order 19) | source-verified |
| Handler | `invoke` at `field-work.ts:1388` — rejects empty/unknown id, frozen ground (`soil.temperatureC <= 0`) and already-tiled fields | source-verified |
| Caller-supplied coefficient rejected | `ignoredArgs` lists `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition`; the handler always uses `DEFAULT_TILE_SYSTEM` (`12 mm/day`, `15 m`, `1.1 m`) | source-verified |
| Mutation | `src/farmbench/engine/tile-drainage.ts#installTile` → `{...field, tileInstalled: true, tile: {...system}}`; `validateTileSystem` bounds coefficient to `[1,50]`, spacing `[5,60]`, depth `[0.3,3]` | source-verified |
| Validator backstop | `src/farmbench/engine/tile-drainage.ts#validateTileSystem`, `#TILE_DESIGN_BOUNDS` | source-verified |
| Night caller | `src/farmbench/engine/automation.ts#advanceDrainageNight` (via `runNightAutomations`) and `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` read `field.drainage` each tick | source-verified |
| Observation | `get_drainage_status` → `tileInstalled`, `effectiveDrainageMmPerDay`, `enablingTool: install_tile` when absent | source-verified |
| Ledger effect | `postLedgerEntry` debit `structures` / credit `cash`, `tileInstallationCostCents(field.acres, system)`; `INSUFFICIENT_FUNDS` names `borrow_operating_line` | source-verified |
| Invariant | `src/farmbench/engine/state/invariants-extra.ts#assertDrainageState` (fractions, tile bounds, condition/gain bands) | source-verified |

## Entity-specific checks

- **Real tile system required by the outlet actions.** `setDrainageOutlet` and `setDrainageBlocked` both check `field.drainage !== undefined` and return `NOT_FOUND` with `enablingTool: 'install_tile'` otherwise (`src/farmbench/engine/water-operations.ts:734,774`). Source-verified.
- **Caller id rejected.** Unknown `fieldId` returns `VALIDATION_ERROR` / `UNKNOWN_FIELD` before any state or cash moves. Source-verified.
- **Caller coefficient rejected.** `install_tile` echoes it in `ignoredArgs`; `setDrainageOutlet` has no coefficient argument at all (schema carries `fieldId`/`field_id`/`mode` only). Source-verified.

## Findings

- No stage-specific finding. The prerequisite chain is source-verified end to end.

Back to the [pack index](README.md).
