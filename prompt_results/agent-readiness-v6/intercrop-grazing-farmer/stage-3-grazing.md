# Stage 3: Grazing — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`graze_cover_crop` (`M/A/E`) with `fieldId`/`field_id`, `herdId`/`herd_id` and integer `days` 1–30; 21-day rest, residual floor, `checkRotation`/`grazePaddock`, feed-reserve credit, manure return, labour cost and record cap.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry / phase | Single `graze_cover_crop` entry, order 152, phase `M/A/E`; `available: state.livestock.length > 0`, `prerequisite: 'livestock'` | source-verified |
| Schema / aliases | `stringArgAny` for field/herd ids; `numberArg(input,'days',1)` | source-verified |
| Dispatcher | `invokeToolCore` passes `context.seed` into the handler for weather | source-verified |
| Rest math | Year-aware elapsed days `(yearIndex−last.yearIndex)*365 + day−last.day` vs `PADDOCK_REST_DAYS_REQUIRED = 21` | source-verified |
| Rotation / residual | `checkRotation(paddock,{tMinC: dailyWeather(seed,day).tMinC})`; `MIN_COVER_FORAGE_KG_HA = 800` | source-verified |
| Engine mutation | `grazePaddock` updates forage/residual/parasite; soil N from `manureKgHa*0.02`; herd `feedReserveKg`, `feedReserveValueCents`, `manureKg` | source-verified |
| Cost / ledger | `max(1, round(consumedKgHa*0.4))` debited to `labor`, once | source-verified |
| Record cap / ids | `MAX_GRAZING_RECORDS = 8`; id `GRAZE-<field>-<year>-<day>-<n+1>` | source-verified |
| Helper reach | `restPaddockGrowth` called by `coverPaddockFor` with hardcoded `rainMm: 0, nitrogenKgHa: 0` | source-verified |
| Observation | Rest days, parasite load and forage projected by `get_intercrop_status` | source-verified |

## Positive path

A rested ruminant herd on a forage-rich field consumes bounded forage, banks feed value and manure N, and records a dated bout with a specific labour charge.

## Negative / guard path

`UNKNOWN_HERD`, `UNSUPPORTED_SPECIES` (with `enablingTool: 'buy_livestock'`), `PRECONDITION_FAILED` for rest/forage/stock, `RECORD_CAP_EXCEEDED` and `INSUFFICIENT_FUNDS` all return unchanged state. **M-60-2:** regrowth during rest ignores live weather and soil N even though both are available in the module.

## Exact source citations

- src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries (order 152)
- src/farmbench/engine/intercropping.ts#grazeCoverCrop#coverPaddockFor#MAX_GRAZING_RECORDS#MIN_COVER_FORAGE_KG_HA
- src/farmbench/engine/grazing.ts#checkRotation#grazePaddock#restPaddockGrowth#PADDOCK_REST_DAYS_REQUIRED#RESIDUAL_MIN_CM#PARASITE_DECAY_PER_REST_DAY
- src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa#stockingDensityAuHa

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-60-2 (Medium):** zero rain/nitrogen during rest regrowth.
