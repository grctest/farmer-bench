# Verification

Source spot-checks performed for this audit, and what was deliberately not run.

## Environment

- Batch rules (`prompt_results/_rerun/RULES.md`): workspace-only, unattended, source-only.
  No permission requests were made and no files outside this target folder were written
  (apart from the `DONE` line in `_rerun/completed.log`).
- No I/O errors (EIO) were encountered on the paths read.

## Not re-probed (runtime)

- No game run, dispatcher probe, work-order execution or live model provider was invoked.
  Every statement about behavior is read from source, not observed. In particular:
  - The day-364/365 forecast overflow (H1) is derived from `dailyWeather`'s explicit
    `RangeError` guard and the unguarded `clock.day + offset` expressions; it was not
    executed.
  - Spoilage, combustion and capacity outcomes were reasoned from the arithmetic in
    `advanceForageNight`/`baleForage`, not from a run.

## Source checks that ground the findings

| Claim | Verified at |
| --- | --- |
| Night cure is wired in the shared Night pass | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`advanceForageNight(next, clock, seed)`) |
| Cut moisture is weather-derived, not a caller label | `src/farmbench/engine/forage.ts#beginForageCut` (`moisturePct` from `dailyWeather`) |
| Raw weather generator used instead of the regime-aware resolver | `forage.ts#beginForageCut`, `forage.ts#advanceCuring`, `registry-work-order-forage.ts#forageToolEntries`, `observe.ts#v6ObservationViews` vs `weather.ts#weatherForRunDay` |
| `dailyWeather` rejects day > 365 | `src/farmbench/engine/weather.ts#dailyWeather` (`RangeError`) |
| Storage capacity constants and intake readout | `forage-constants.ts#FORAGE_STORAGE_CAPACITY_KG`, `storage.ts#storageIntakeRuleReadout` |
| Spoilage floor | `forage.ts#advanceForageNight` (`Math.floor(trackedKg * dailyLossRate)`) |
| Combustion cap | `forage.ts#FORAGE_COMBUSTION_MAX_LOSS_SHARE` (0.2), `advanceForageNight` |
| Wet-bale refusal and sale gate | `forage.ts#WET_BALING_SEVERE_MOISTURE_PCT`, `#haySiloHeatingRisk`, `#forageLotSaleBlockReason`; `markets.ts#sell_forage` |
| Provenance + ordinary hay lot mint | `forage.ts#baleForage`, `core/ids.ts#canonicalForageInventoryLotId` |
| Starting fleet lacks forage machines | `src/farmbench/catalog/data/equipment.json` (`starting_fleet`) |
| Only sale-side forage lenses exist | `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` |
| Forage streams are isolated | `src/farmbench/core/rng.ts#RNG_STREAMS` (`forage`, `forage.spoilage`, `forage.combustion`) |

## Limitations

- Line numbers can drift between commits; findings name symbols as well as files.
- The 365-day profit outcome is not claimed: it is inferred from catalog prices
  (`hay` 18 ¢/kg), machinery prices and the cut-window gates, not from a played run.
