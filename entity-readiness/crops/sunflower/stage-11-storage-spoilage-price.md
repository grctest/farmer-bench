# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price (`sunflower`)

**Stage verdict: Not functional (storage sub-loop for this crop).** Every
storage, drying, self-heating and spoilage-to-price helper exists, but none
can touch a sunflower lot because harvest mints it in pounds while every
storage/Night path requires bushels or a `storageQuality` record that harvest
never stamps.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Safe band 8–10%, prep 180-day freshness, 0.6/0.45/1.0 multipliers | `drying.ts:68` `safeStorageMoisture`; `storage-logistics.ts:150-154` `BIN_PREP_MULTIPLIER_PREPPED/BAITED/UNPREPPED`, `:183-209` freshness selection | source-verified | Exposed | pass |
| `estimateDrying` / `planDryerBatch` / `aerationEquilibriumMoisturePct` | `drying.ts:79`, `#planDryerBatch`, `#aerationEquilibriumMoisturePct`, `#dryerBatchFuelGallons` (`lat.md/crop-operations.md:23`) | source-verified | Exposed | pass (helpers) |
| `binMixingDecision` / `binMixingSpoilageShare` | `storage-logistics.ts:562`, `:647`; Night spread at `market-system.ts:309-314` | source-verified | Effective | partial (lb lots skipped) |
| `advanceWetHoldingClocks` | `storage-logistics.ts:263`; Night caller `market-system.ts:233-252` | source-verified | Executed | partial (no clock on sunflower lot) |
| `grainNightShrinkLoss` / `binSpoilageLossBu` | `drying.ts:236`, `storage-logistics.ts` spoilage helpers; Night caller `market-system.ts:326-363` | source-verified | Executed | **fail — SF-01** |
| `advanceStoredCropQuality` / `grainGradeAfterStorageDays` | `crop-quality.ts:465-511`, `:900-919`; Night caller `agronomy.ts:1365` | source-verified | Executed | **fail — SF-01** |
| `siloHeatingRisk` oilseed accelerated rot (>20% / >20 °C / 24 h) | `storage-logistics.ts:441-456` generic predicate; `:463-486` lot scan; `:488-523` `SILO_HEATING_EVENT_PROPOSAL` is a proposal with no caller; Night notice at `market-system.ts:334-349` | source-verified | Effective | **fail — SF-01/SF-03** |
| Wet-holding clock stamped at harvest | `drying.ts:606` `wetHoldingClockAtHarvest` has exactly one caller: `tools/registry/storage.ts:1288` inside `store_root_crop` (`:1330`); harvest completion never stamps it | source-verified | Executed | **fail — SF-01** |
| `store_grain` accepts oilseed | `storage.ts:1047-1099` requires `lot.unit === 'bu'` at `:1086`; sunflower lot `unit='lb'` (`crop-completion.ts:658`) → `NON_GRAIN_STORAGE_PROFILE` | source-verified | Reachable | **fail — SF-01** |
| Bin-entry safety gate | `engine/bin-entry.ts#binEntryAllowed`; storage tools gate on structure/capacity (`storage.ts:1100-1131`) | source-verified | Reachable | pass (but unreachable for sunflower) |
| Spoilage reaches sale price | `settledLotPriceCents` (`market-sale-paths.ts:108`) reads lot `grade`/`valueCents`; storage grade never changes for sunflower; `mycotoxinRiskIndex` (`drying.ts:565-585`) needs `storageHours>0`, sunflower lot has `wetHoldingHours` absent → `??0` at `markets-tool-sell-spot.ts:388` | source-verified | Settled | **fail — SF-01/SF-02** |
| Night wiring exists | `tick.ts#runTick` canonical order; `agronomy.ts:1365`, `market-system.ts:233/326` run at Night | source-verified | Executed | pass (but filtered out by unit) |

## Full trace

- **Public tool/action + exact schema.** `store_grain` — domain `storage`,
  phase `M/A/E` (`tools/registry/storage.ts:1047-1051`); args `lotId`,
  `structureId`; rejects non-bu lots at `:1085-1099`. `manage_storage`
  (`:1018`) with `dry_batch`, bin prep, aeration actions; `manage_bins`;
  `store_root_crop` (`:1330`, the only `wetHoldingClockAtHarvest` caller at
  `:1288`). `get_storage_status`/`get_observation` expose spoilage.
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  uniqueness `:432-441`; `availableToolsForState` `:498-517`;
  `providerVisibleTools` `:520-522`. `store_grain` is registered and visible
  to an agent holding a sunflower lot, then rejects it with
  `NON_GRAIN_STORAGE_PROFILE` (a specific, non-destructive rejection).
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169/1387`;
  storage is not in `DRY_RUN_DOMAINS` (`registry.ts:198-209`), so no preview;
  lot/structure ids normalized by `TOOL_ARG_ALIASES`.
- **invokeTool → handler.** `dispatcher.ts:798/881`; `store_grain` handler
  `storage.ts:1053-1170`; `manage_storage` `estimateStorage`
  (`:855-974`); `store_root_crop` `:1330+`.
- **Engine mutation.** For bushel lots: night shrink via
  `market-system.ts:293-363` (`grainNightShrinkLoss`, `binMixingSpoilageShare`,
  `grainGradeAfterAging`, `settlementGradeAfterStorage`), wet clocks via
  `advanceWetHoldingClocks` (`:233`), storability decay via
  `agronomy.ts:1365` `advanceStoredCropQuality`. For sunflower: **none** —
  `market-system.ts:294-298` returns the lot unchanged because
  `lot.unit === 'lb'` is neither `'bu'` nor a root weight unit.
- **Scheduler / Night caller.** All storage helpers have live Night callers,
  but the unit filter excludes the crop; `SILO_HEATING_EVENT_PROPOSAL`
  (`storage-logistics.ts:504`) is documentation only.
- **Persisted state + invariants.** `InventoryLotState.unit`, `moisturePct`,
  `storageStructureId`, `wetHoldingHours`, `storageQuality`, `grade`,
  `valueCents`; `state/invariants.ts` safe-integer quantity checks.
  A sunflower lot persists with no bin, no clock, no storability record.
- **Observation / alert.** `observe-views.ts:354-400` computes storage/
  mycotoxin previews from lot moisture and bin temperature; for sunflower
  the temperature/hours inputs are neutral, so the preview understates risk.
  `SILO_HEATING` enabling tool `manage_storage` at
  `observe-alerts.ts:1506` is never emitted for sunflower.
- **Ledger / NAV settlement.** For bushel lots, shrink reduces quantity and
  `valueCents` and grade degradation reduces the graded quote; for sunflower
  the lot keeps full quantity/value/grade to sale, so spoilage costs that
  bushel oilseeds pay are not incurred (`settledLotPriceCents` cap at
  `market-sale-paths.ts:162-167`).
- **Evidence class.** All source-verified; no runtime probe.

## Notable gaps

- **SF-01 (Critical):** an entire advertised production stage is unreachable
  for `sunflower`. The fix must add a lb-aware storage path (accept `unit:'lb'`
  in `store_grain` with capacity conversion via the 28–32 lb/bu basis, stamp
  `wetHoldingClockAtHarvest`/`storageQuality` at harvest completion, and let
  Night shrink/grade aging operate on lb lots), or explicitly gate the crop
  out of the storage promise.
- **SF-03 (High):** `siloHeatingRisk` is not oilseed-specific and the
  `silo_heating` event is an unimplemented proposal; for sunflower the notice
  path is also unreachable.
- **SF-02 (High):** the same unit filter disables elevator severe-moisture
  rejection, drying fee and scale shrink at sale.
