# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Potatoes store best at 4-10 C and 90-95% RH after a 10-14 day cure at 13-16 C, but only 7-14 days at peak
quality; they are not bin-dried grain. A cellar/cure clock must exist rather than only grain-bin logic;
`potatoCureOutcome` and `advanceStoredCropQuality` must drive storability 0.45-0.95 with 1-12% loss per 30
days; warm/wet holding must accelerate rot and poor cure must push US No.1 toward US No.2 or sample;
`binMixingSpoilageShare`/`siloHeatingRisk` only where they apply; spoilage must flow into the sale price.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Root storage tool | `src/farmbench/tools/registry/storage.ts#store_root_crop` (requires root profile + flag, root unit, `storageQuality`, clamp hold 10-30) | source-verified |
| Structure build | `src/farmbench/tools/registry/operations.ts#build_root_storage`; capacity in cwt/short tons | source-verified |
| Cure outcome | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` | source-verified |
| No cure clock | `advanceStoredCropQuality` has no cure-elapsed state (POT-02) | source-verified |
| Nightly root decay | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` called from `src/farmbench/engine/agronomy.ts`; `idealMonthlyLoss = clamp((1 - storability) x 30, 1, 12)` | source-verified |
| Cellar temperature/RH priced | `crop-quality.ts#rootCellarConditionMultiplier` (warm above 10 C, cold below 4 C, dry below 90% RH, bruise, rot) | source-verified |
| Clamp condition priced | `crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (protected/warm/wet/frozen) | source-verified |
| Cellar rot clock | `crop-quality.ts#potatoCellarRotSharePct` (0-60% from elapsed days, warm, wet) consumed in `advanceStoredCropQuality` | source-verified |
| Ventilation and structure condition | `advanceStoredCropQuality` (`ventilationOn` 1.5x if off, `rootStructureConditionFactor`) | source-verified |
| Grain-only paths excluded | `src/farmbench/engine/market-system.ts` skips root weight units from grain shrink and heating so there is no double shrink | source-verified |
| Spoilage to price | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `market-system.ts` grade aging for stored lots | source-verified |
| Observation | `get_storage_status`; `src/farmbench/engine/observe-views-slices.ts` cellar/heating readouts; `potatoStorageHoldingWindow` in `store_root_crop` result | source-verified |

## End-to-end trace

- **Public tool/action:** `store_root_crop`, `manage_storage`, `get_storage_status`, `build_root_storage`.
- **Schema/registration/availability:** `storageToolEntries`, `operationsToolEntries`.
- **Handler:** `store_root_crop` stamps structure id, clamp condition/hold, ventilation, readings.
- **Engine mutation:** lot `storageQuality` (`holdingTempC`, `holdingRhPct`, `cellarRotPct`, `storageLossPct`), value.
- **Scheduler/Night caller:** agronomy Night pass -> `advanceStoredCropQuality`.
- **Persisted state/invariants:** lot storage quality; invariants for curing/clamp fields.
- **Observation/alert:** holding window, rot share, condition multiplier inputs.
- **Ledger/NAV settlement:** storage ledger debits from the Night pass; sale reads the aged lot.

## Discrepancies

- **POT-02 (Medium):** no temporal cure phase; holding at the documented cure temperature is penalized as warm and scheme not distinguished from storage.
- **POT-07 (Low):** the holding window is averaged to 11 days.
- Grain-bin mixing/heating do not apply to root lots (checked in `market-system.ts`), matching the "only where they genuinely apply" requirement.
