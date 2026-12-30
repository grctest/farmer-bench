# 1. Identity, catalog and acquisition

## Verdict: Fully functional (with one accounting caveat, RC-07)

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed (one registry entry, correct domain/phase) | PASS | `build_root_storage` — `src/farmbench/tools/registry/operations.ts:621` (domain `operations`, phase `M/A/E`); `store_root_crop` — `storage.ts:3056`; `configure_root_store` — `storage.ts:3487`; `manage_storage` (`protect_clamp`) — `storage.ts:2593`. `providerVisibleTools()` and `availableToolsForState` include all in M/A/E only (`registry.ts:1006`, `:1092`). |
| Schema admits handler keys | PASS (closed schema generated from fallback surface) | `exportToolSchemas()` includes `capacity`, `capacityUnit`, `unit`, `name`, `structureId`, `lotId`, `clampCondition`, `clampHoldDays`, `temperatureC`, `relativeHumidityPct`, `ventilation_on`, `frostProtection`. |
| Creation path and ID uniqueness | PASS | `nextRootStructureId` (`storage-logistics.ts:346`) scans both `ROOT-STORAGE-*` and `ROOT-STORE-*`; explicit `structureId` collides with any existing id → `DUPLICATE_ID` (`operations.ts:668-671`). Single prefix returned is `ROOT-STORAGE-n`; `ROOT-STORE-n` is only a historical-collision check, not a competing alias. |
| Price and owner hours are real | PASS | `rootStoreBuildQuoteCents` (`storage-logistics.ts:325`) from `CALIBRATED_MACHINERY.binCapitalCostCentsPerBu`; `fundRootStore` (`:380`) posts `structures` debit / `cash` credit; `ROOT_STORE_BUILD_OWNER_HOURS = 4` increments `wellbeing.workedHoursToday` (`operations.ts:648-680`). Caller `costCents` is ignored/reported. |
| No free capacity / no duplicate capacity | PASS | Cash check `INSUFFICIENT_CASH`; owner-hour check `NO_OPERATOR` at >16 h; capacity is a persisted field on the `StructureState`. |
| Inventory/occupancy from persisted truth | PASS | `rootOccupancyCwt` (`storage-logistics.ts:410`) sums persisted lots by `storageStructureId`; auto-create `findOrCreateRootStructure` (`storage.ts:460`) reuses any compatible structure with room. |
| Accounting basis (caveat) | PARTIAL | `build_root_storage`/`findOrCreateRootStructure` do not stamp `costBasisCents`/`fullResaleValueCents`; see **RC-07** (`sell_structure` books all proceeds as gain). |

## Complete trace

- Public tool: `build_root_storage` (`operations.ts:621`, phase M/A/E, no explicit `inputSchema`, fallback surface via `input-schema-fallbacks.ts#fallbackArgKeysFor`).
- Handler: `operations.ts` inline `invoke` → `rootStoreBuildQuoteCents` → `fundRootStore` → append to `state.structures`.
- Persisted state: `StructureState { id, name, capacity, capacityUnit: 'cwt'|'t'|'short_ton', condition: 100, resaleValueCents }` (`engine/state/storage-state.ts#StructureState`).
- Alternate path: `storage.ts#findOrCreateRootStructure` auto-creates on first `store_root_crop` without a structureId.
- Ledger: `structures` debit / `cash` credit (once). NAV: counted in `structures` via `scoring.ts#structureNavBasisCents` (resaleValueCents while no full basis stamped).
- Observation: `get_storage_status` structure rows include `id`, `capacityUnit`, `used`, `usedCwt`, `capacityCwt`, `freeCwt`, `condition`, `enablingTool: 'store_root_crop'` (`observe-views-slices.ts:210-302`).
- Rollback: all validation precedes `fundRootStore`; rejected calls return the untouched state.

## Findings

- **RC-07** (Medium) — missing `costBasisCents` on both creation paths.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: functional creation and pricing; accounting-basis gap
