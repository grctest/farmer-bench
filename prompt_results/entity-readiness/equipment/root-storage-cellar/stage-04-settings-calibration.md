# Stage 4 — Settings and calibration

Verdict: **Not functional.** The cure/hold temperature, relative humidity, ventilation and cure/clamp timers described by the catalog and prompt are published as prose or result data only; no persisted setting exists, no tool writes one, and the Night decay path does not read one.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Catalog holds potato 4–10 °C / 90–95% RH, cure note 10–15 °C, 168–336 h holding | `src/farmbench/catalog/data/grain-handling.json` (potato profile) | source-verified |
| Catalog sugar-beet clamp 240–720 h with frost-protection note, no temp/RH values | same file (sugar_beet profile) | source-verified |
| `StructureState` has no temperature/humidity/ventilation/cure fields | `src/farmbench/engine/state/storage-state.ts:9-24` | source-verified |
| `InventoryStorageQualityState` has no setting fields; `curingDays` is a scalar record | `storage-state.ts:62-78` | source-verified |
| `advanceStoredCropQuality` reads only storability and elapsed ordinal | `src/farmbench/engine/crop-quality.ts:465-511` | source-verified |
| `curingDays` is read only by invariant validation and emitted once by `store_root_crop` | `src/farmbench/engine/crop-quality.ts:405,434`; `tools/registry/storage.ts:1486`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:149-179` | source-verified |
| No tool named for setting cure/hold/ventilation (full tool-name sweep) | `tools/registry/**` name scan | source-verified |
| Settings echoed to the agent are `storageTemperatureC`/`storageHumidityPct` result data | `tools/registry/storage.ts:1489-1491` | source-verified |

## Full trace

- **Public tool / action + exact schema.** None for settings. The closest read-only surfaces are `get_structure_status` (`tools/registry/infrastructure.ts:222`) and `get_storage_status` (`tools/registry/observability.ts:126`); neither exposes a settable cure/hold band.
- **Registration / availability predicate.** Not applicable — no registry entry.
- **Handler.** `store_root_crop` handler copies `profile.safe_storage_temperature_c` and `profile.safe_storage_relative_humidity_pct` into `data` only (`storage.ts:1489-1490`); it does not write them to the structure or lot.
- **Engine mutation.** None attributable to settings.
- **Scheduler / Night caller.** `advanceStoredCropQuality` runs at Night (`agronomy.ts:1363-1366`) but its inputs are `storability`, `storedYearIndex`, `storedDay`, `storageLossPct` — not settings. `grainNightShrinkLoss` (`drying.ts:236-257`) reads lot moisture/spread and structure prep state, not a cellar setting.
- **Persisted state + invariants.** No persisted setting to validate; `curingDays` is bounded as a non-negative integer by `invariants-sensing-marketing-water.ts:149-179` but never consumed as a clock.
- **Observation / alert.** None for a drifted or wrong setting; `StorageObservation` (`observe-views.ts:755-780`) has no setting fields.
- **Ledger / NAV settlement.** No setting-driven cost or value effect.
- **Exact source symbols.** `engine/state/storage-state.ts#StructureState`, `#InventoryStorageQualityState`; `engine/crop-quality.ts#advanceStoredCropQuality`, `#potatoCureOutcome`; `tools/registry/storage.ts#store_root_crop`; `catalog/data/grain-handling.json`; `engine/observe-views.ts#StorageObservation`.

## Gaps

- **RSC-04 (High):** no live setting → "a cellar left at the wrong setting visibly changes decay" is impossible, and "the agent can see and correct a drifted setting" is impossible. Fix: add `cureTemperatureC`, `holdTemperatureC`, `relativeHumidityPct`, `ventilationOn`, `cureUntilDay` to `StructureState`/lot seam, expose a `configure_root_store` tool, and consume them in a single Night decay helper.
- **F24-01 (Medium):** holding-window hours remain advisory.
