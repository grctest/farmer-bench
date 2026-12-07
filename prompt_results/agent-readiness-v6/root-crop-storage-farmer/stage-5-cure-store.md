# Stage 5 — Cure and store

Tools: `build_root_storage` (`M/A/E`), `store_root_crop` (`M/A/E`), `manage_storage` actions `prep_bin`/`protect_clamp`, `configure_root_store` (`M/A/E`). Night writer: `advanceStoredCropQuality`. Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Root storage tools registered in `storageToolEntries`; root profile requires `handling_class=root` | source-verified | `src/farmbench/tools/registry/storage.ts#storageToolEntries:1810`; `src/farmbench/catalog/data/grain-handling.json:182-201,270` |
| Reachable | Lot must be a root weight unit with curing/storability record; structure may be named or auto-created and funded | source-verified | `src/farmbench/tools/registry/storage.ts:2302-2435`; `findOrCreateRootStructure:259` |
| Executed | Handler sets `storageStructureId` and storage-quality record; Night runs `advanceStoredCropQuality` | source-verified | `storage.ts:2440-2461`; `agronomy.ts:2137-2144` |
| Effective | Night shrink uses storability, cellar temp/RH, clamp condition, structure condition, ventilation | source-verified | `crop-quality.ts:1414-1467` |
| Observable/recoverable | Capacity/lot/quality refusals are specific codes with enabling tools; `potatoStorageHoldingWindow` in status | source-verified | `storage.ts:2290-2434` |
| Settled/durable | Structure capital posts once via `fundRootStore`; lot shrink is single-writer at Night | source-verified | `storage-logistics.ts#fundRootStore:228`; `market-system.ts:499-507` |
| Repeatable/economical | Long storage is the economic edge; not established without a run | not re-probed | — |

## Trace

- **Tool/schema:** `build_root_storage` (capacity, `capacityUnit`/`unit`), `store_root_crop` (lotId, structureId, temperatureC, relativeHumidityPct, ventilationOn, clampCondition/frostProtection, clampHoldDays).
- **Registration/availability:** phase `M/A/E`; requires root lot with quality record.
- **Handler:** `storageToolEntries` entries; `build_root_storage` in `operationsToolEntries` (`operations.ts:499`).
- **Engine mutation:** creates/funds `StructureState`, stamps lot storage fields.
- **Scheduler/Night caller:** `agronomy.ts:2139` calls `advanceStoredCropQuality` at Night; `market-system.ts:505` deliberately skips root weight units, confirming a single writer. `applyRootFrostExposure` runs at Night too (`agronomy.ts:2146`).
- **Persisted state/invariants:** `storageQuality` (storability, storedYearIndex/Day, clampCondition, holdDays, holdingTempC/RhPct, ventilationOn); validated by `invariants-sensing-marketing-water.ts:187`.
- **Observation/alert:** storage status holding window; frost-protected flag (`observe.ts:449`).
- **Ledger/NAV:** structure capital debits `structures`/credits `cash`; structure counts to NAV.
- **Source symbol:** `src/farmbench/tools/registry/storage.ts#storageToolEntries`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt`.

## Defects

- **F24-01 (High):** `store_root_crop` accepts `clampCondition`/`frostProtection` and persists it, and **defaults to `protected`**, without requiring a real structure regime or posting the paid protection cost that `manage_storage protect_clamp` charges (1,200c). The clamp multiplier in Night decay therefore reads `protected` (×1) for every default store.
- **F24-02 (High):** `store_root_crop` persists caller `temperatureC`/`relativeHumidityPct` as `holdingTempC`/`holdingRhPct` with only a physical-range check (-5..40, 0..100), not the catalog 4-10C/90-95% band that `configure_root_store` enforces. Night rot (`potatoCellarRotSharePct`, `rootCellarConditionMultiplier`) consumes those caller values.
- **F24-03 (Medium):** `clampHoldDays` defaults to the lot's curing window (`quality.curingDays ?? 14`), but `potatoCureOutcome` can return 5 or 8 curing days (warm soil). Those defaults are below the enforced 10-30 band, so `store_root_crop` refuses an omitted `clampHoldDays` on early/warm harvests.

## Verdict

**Partially functional.** Storage is reachable, executes, persists and decays through one Night writer, but the clamp/condition and cellar-climate inputs are caller-trusted and the default hold can be refused. Runtime not re-probed.
