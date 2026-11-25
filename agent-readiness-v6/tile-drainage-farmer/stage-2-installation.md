# Stage 2 — Installation

## Stage verdict: Partially functional

`install_tile` is registered once, reachable, posts catalog-derived cost and mutates the field, but the tile design coefficients are caller-supplied with only positivity validation and no published upper bounds.

## Scope

Verify field aliases, spacing/depth/coefficient bounds, frozen-ground and cash gates, catalog-derived cost, ledger posting, and the `*` registry phase versus dispatcher night mutation locks.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `install_tile` field_work, `phase:'*'`, single entry at `fieldWorkToolEntries` (field-work.ts:829-838) | source-verified |
| Provider schema/fallback/aliases | fallback keys include `fieldId`/`field_id`, `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction` (input-schema-fallbacks.json, install_tile) | source-verified |
| Dispatcher validation | `normalizeToolArgKeys` (registry-types.ts:274), `validateToolArgs` (tool-validation.ts:39), night mutations rejected despite `*` phase (dispatcher.ts:1014-1035) | source-verified |
| Handler | `installTile` handler rejects duplicate tile, frozen soil (`temperatureC <= 0`), validates fractions, computes `tileInstallationCostCents(field.acres, system)`, checks cash, posts `structures`/`cash` ledger and calls `installTile` (field-work.ts:838-971) | source-verified |
| Engine mutation | `installTile` copies the validated `TileSystem` onto `field.drainage` (tile-drainage.ts:95-102); `tileInstallationCostCents` uses `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre`, ignoring caller cost (tile-drainage.ts:82-91) | source-verified |
| Scheduler/Night caller | synchronous mutation; no work order | source-verified |
| Persisted state/invariants | `field.drainage` validated by `assertFieldDrainage` (tile-drainage.ts:322) and `assertStateInvariants` (invariants.ts:89) | source-verified |
| Observation | `get_drainage_status` and `get_field_status` expose installed tile and condition | source-verified |
| Ledger/NAV/scoring | cost debits `structures`, credits `cash`; structures carry condition-driven NAV write-down (scoring.ts#environmentalQualityBreakdown) | source-verified |

## Positive path

With unfrozen ground, sufficient cash and no prior tile, the tool charges `acres × 95000¢`, posts a balanced entry and installs a 15 m / 1.1 m system; default design is catalog-based.

## Negative/guard path

Duplicate install, `temperatureC <= 0`, invalid fractions and insufficient cash return `VALIDATION_ERROR` or `INSUFFICIENT_FUNDS` without mutation; night calls are rejected by the dispatcher even though the registry advertises `*`.

## Findings

- **TD-01 (High):** `validateTileSystem` (tile-drainage.ts:60-79) checks only finite positive spacing/depth/coefficient and a positive integer cost; an agent can install a 1e9 mm/day coefficient at the fixed catalog price, forging drainage physics. Fix: add published min/max bands to `validateTileSystem` and clamp `install_tile` inputs in `src/farmbench/tools/registry/field-work.ts#installTile` handler before pricing.

Source label: source-verified throughout. No runtime probe was run.
