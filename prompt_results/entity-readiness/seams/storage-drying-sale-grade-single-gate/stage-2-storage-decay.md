# Stage 2 — Storage decay

## Scope

`advanceStoredCropQuality` changes grade and temperature on the documented Night cadence.

## Trace (evidence class: source-verified)

| Element | Detail |
|---|---|
| Public tool | `manage_storage` (`enter_bin`, `aerate`, `dry`, `move`) sets the persisted `storageQuality` record that Night reads (`src/farmbench/tools/registry/storage.ts:2593`); observation via `get_storage_status` (`observability.ts:247`) |
| Handler | Night is the sole grade writer. There is no direct "decay" action — the handler writes state, and the scheduler's Night pass calls `advanceStoredCropQuality(state.inventory, context.completedClock, state.structures, state)` only when `context.completedClock.phase === 'night'` (`src/farmbench/engine/agronomy.ts:2401`) |
| Engine mutation | `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:1319`) ages grain/root/produce/forage/flower lots in place from `storedYearIndex/storedDay` elapsed ordinal, rewrites `grade` (`grainGradeAfterStorageDays`, `regradedRootGrade`, `produceHoldingLoss`), reduces `valueCents`/`quantity`, caps cumulative `storageLossPct` at 0.95 and drops zero-quantity lots. Barley germination decays at the same pass. |
| Night caller | `agronomy.ts:2401` inside the Night branch of the field/Night completion pass (4-phase clock, once per Night tick). Co-storage risk indexes are refreshed each Night by `applyCoStoredRiskIndexesNight` (`src/farmbench/engine/drying.ts:1686`, invoked from `market-system.ts#createMarketSystem`) after grades age. |
| Observation | `get_storage_status` publishes `moisturePct`, `wetHoldingHours`, `mycotoxinIndex`, `heating`, `nextDaySpoilagePct`, `storageLossPct` and `grainTemperatureSource` (`grainStorageRiskReadout`, `drying.ts:1834`); `storage:aeration:<lot>` alerts name `manage_storage` when moisture exceeds today's equilibrium |
| Ledger effect | No cash posting for the decay itself. Quantity/value loss reduces the inventory NAV bucket; the lot is valued once at `computeNav` (`scoring.ts:852-861`). |
| Temperature detail | `grainTemperatureC` is **not** rewritten by `advanceStoredCropQuality`. It is stamped at bin entry from the resolved aeration air (`src/farmbench/engine/bin-entry.ts:219-227`) and read by `lotBinTemperatureC`/`mycotoxinRiskIndex`; a missing reading is disclosed as a labelled provisional warm-grain assumption in `get_storage_status` (`observability.ts:281-292`). This differs from the stage wording ("changes grade and temperature") — recorded as F3 (Low). |
| Source symbols | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/agronomy.ts` (Night call site), `src/farmbench/engine/drying.ts#applyCoStoredRiskIndexesNight`, `#ownMycotoxinRiskIndexForCoStorage` |
| Evidence class | source-verified |

## Stage verdict

**Fully functional for grade/shrink (source-verified); temperature is not advanced by the Night writer (F3, Low).** Decay is a single Night writer with an observable readout and a NAV consequence. Not runtime-probed.

**Post-implementation status:** F3 is closed and verified — `lat.md/crop-operations.md` records grain temperature as a bin-entry/aeration fact, and a regression test locks the Night pass behaviour. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status).
