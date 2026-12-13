# Stage 2 - Installation

Trace `install_tile`: field aliases, spacing/depth/coefficient bounds, frozen-ground and cash gates, catalog-derived cost, ledger posting, and the registry `*` phase versus dispatcher mutation locks.

Verdict: **Partially functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | One registration in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`field-work.ts:1366-1500`), domain `field_work`, phase **M/A/E** (not `*`). | source-verified |
| Aliases | Handler reads `fieldId|field_id` (`:1377`). | source-verified |
| Reachable | Needs an untiled field, soil above freezing (`soil.temperatureC <= 0` -> `VALIDATION_ERROR` "frozen ground cannot be trenched", `:1397-1403`) and cash for `tileInstallationCostCents(acres, DEFAULT_TILE_SYSTEM)` (`:1450-1463`); insufficient cash names `borrow_operating_line`. | source-verified |
| Executed | `src/farmbench/engine/tile-drainage.ts#installTile` validates the system and writes `tileInstalled: true` with the design (`tile-drainage.ts:163-168`); the handler posts `structures`/`cash` through `postLedgerEntry`. | source-verified |
| Effective | The installed `tile` is what `effectiveDrainageCoefficientMmPerDay`, `tileDrainageForSoilWater` and `tileReopensField` consume. | source-verified |
| Observable | Success returns `system`, `tileCondition`, `waterwayCondition` and any `ignoredArgs` (`:1480-1496`). | source-verified |
| Settled | Capitalized to `structures` (correct for an asset), but cash is written as `state.finance.cashCents - costCents` rather than recomputed from the ledger (`:1471-1478`, D-03). | source-verified |

## Trace

- `install_tile { fieldId, ...design }` -> frozen gate -> `system = DEFAULT_TILE_SYSTEM` (the only design ever installed) -> cost 95,000 c/ac x acres -> ledger -> `field.drainage`.
- Caller design keys (`spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition`) are collected into `ignoredArgs` when present (`:1404-1413`) but never validated against `TILE_DESIGN_BOUNDS` (`tile-drainage.ts:78-93`). `validateTileSystem` has no public-surface caller; it runs only on persisted state and engine helpers (`invariants-extra.ts:2101`, `tile-drainage.ts:148`, `:165`, `:444`, `:565`). The prompt's note that TD-01 is resolved by validating caller design is **not** borne out by current source (D-02).
- Waterway fractions are not installable: the handler always starts from `wetSpotFraction: 0, waterwayFraction: 0` for a drainage-less field (`:1414-1430`), so a waterway can never be created through this tool; `waterwayFraction` can only persist from the opening scenario.
