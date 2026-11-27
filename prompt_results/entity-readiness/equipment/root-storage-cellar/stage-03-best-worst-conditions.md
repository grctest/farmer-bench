# Stage 3 — Best and worst conditions

Verdict: **Partially functional.** Storability (0.45–0.95) and 1–12% per-30-day shrink are real and applied at Night, and harvest cure/blight/sugar/tare grading is live. Temperature, humidity, ventilation and the cure/clamp timers are advisory data only, and a failed cellar does not accelerate decay.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Potato storability clamped 0.45–0.95 and loss 1–12% / 30 d derived | `src/farmbench/engine/crop-quality.ts:89-129` (`:111-116`) | source-verified |
| Cure days 5/8/14/21 from soil temperature, not a 10–14 d maintained band | `crop-quality.ts:99-106` | source-verified |
| Sugar-beet storability 0.55–0.95, clamp days from catalog | `crop-quality.ts:251-275`, `178` | source-verified |
| Harvest attaches `storageQuality` (cure days, storability, storage loss, sugar/tare) | `crop-quality.ts:376-438` | source-verified |
| Night decay uses elapsed days + storability only | `crop-quality.ts:465-511` (`:469-507`) | source-verified |
| Live Night caller exists in the agronomy system | `src/farmbench/engine/agronomy.ts:1363-1366` | source-verified |
| Catalog potato hold 4–10 °C / 90–95% RH and sugar-beet clamp notes exist but are not persisted | `src/farmbench/catalog/data/grain-handling.json` (potato, sugar_beet profiles) | source-verified |
| `store_root_crop` echoes catalog temp/humidity as result data only | `tools/registry/storage.ts:1489-1491` | source-verified |
| Root grade regrades with loss via live helper | `crop-quality.ts:494-500`; `src/farmbench/engine/application-constraints.ts:1376-1394` | source-verified |
| Failed cellar does not change spoilage multiplier | `engine/infrastructure-assets.ts:306-311`; `engine/market-system.ts:306-308` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `store_root_crop` (`storage.ts:1330`) returns `storageTemperatureC`, `storageHumidityPct`, `storability`, `curingDays`, `handlingNotes` (`:1485-1491`) — informational. No tool sets a cure/hold temperature, humidity or ventilation mode (tool-name sweep over `tools/registry/**` found no such action).
- **Registration / availability predicate.** `harvestQualityOverlay` is engine-side (invoked by harvest settlement), not a tool; `advanceStoredCropQuality` is engine-side with no tool surface.
- **Handler.** `potatoCureOutcome`/`sugarBeetStorability` are called from `harvestQualityOverlay` (`crop-quality.ts:389-437`) at harvest; results are written to `lot.storageQuality`.
- **Engine mutation.** `advanceStoredCropQuality` recomputes `targetLoss = 1-(1-monthlyLoss)^(elapsed/30)`, scales `quantity` and `valueCents` by `keep`, regrades root lots, and stores `storageLossPct` (`crop-quality.ts:484-507`).
- **Scheduler / Night caller.** `agronomy.ts:1363-1366` calls it only when `completedClock.phase === 'night'`. A second, independent nightly shrink runs in `market-system.ts:293-373` (see stage 5).
- **Persisted state + invariants.** `InventoryStorageQualityState` (`storage-state.ts:62-78`) has no temperature/humidity/ventilation fields; `assertStorageQualityState`-style checks live in `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:149-179` for curing days/storability bounds.
- **Observation / alert.** No cure-progress, temperature, humidity or storability-expiry alert: `get_storage_status` is grain-only (`tools/registry/observability.ts:126-178`); `StorageObservation` lacks those fields (`engine/observe-views.ts:308-321`).
- **Ledger / NAV settlement.** Shrink reduces `lot.valueCents`, which flows into NAV inventory (`scoring.ts:452-460`); no separate ledger entry for quality loss.
- **Exact source symbols.** `engine/crop-quality.ts#potatoCureOutcome`, `#sugarBeetStorability`, `#harvestQualityOverlay`, `#advanceStoredCropQuality`; `engine/agronomy.ts#createAgronomySystem`; `engine/application-constraints.ts#regradedRootGrade`; `tools/registry/storage.ts#store_root_crop`; `engine/observe-views.ts#grainStorageView`.

## Gaps

- **RSC-04 (High):** the 13–16 °C cure, 4–10 °C / 90–95% RH hold and 10–14 / 7–14 day timers never become persisted settings; decay is a pure function of days since harvest and storability. A cellar left at the wrong setting cannot visibly change decay because there is no setting to change.
- **RSC-05 (High):** a weather-damaged cellar spoils roots at the same rate as a sound one (see stage 6).
- **F24-01 (Medium, preserved ID):** `short_term_holding_hours` (potato 168–336 h, sugar beet 240–720 h) is advisory; no `ROOT_HOLDING_WINDOW_EXCEEDED` alert exists.
