# Silo-heating warm-wet-grain farmer - verification

## Evidence basis

Static source audit of current `src/farmbench` plus the non-test `lat.md` design docs and the root `README.md`. No app run, no dispatcher probe, no live model provider, no full test suite. Runtime statements are marked "runtime not re-probed".

Fixed setup that would apply to a runtime probe: `--seed 1`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Read

- Prompt: `prompts/environmental-prompts/66-silo-heating-warm-wet-grain-farmer.md`.
- Docs: all non-test `lat.md` doc files (plans, deferred, tests and cache excluded) plus `README.md`; storage and spoilage are documented in `lat.md/crop-operations.md:31`, environment integration in `lat.md/environmental-systems.md`, weather in `lat.md/weather.md`.
- Source: `src/farmbench/engine/storage-logistics.ts`, `market-system.ts`, `drying.ts`, `observe-views-slices.ts`, `observe-views.ts`, `observe-alerts.ts`, `food-safety.ts`, `bin-entry.ts`, `scoring.ts`, `state/storage-state.ts`; `src/farmbench/tools/registry/storage.ts`, `observability.ts`; `src/farmbench/catalog/data/events/events.json`, `grain-handling.json`; `src/farmbench/runner/lifecycle-drivers-environmental.ts`.
- Prior run in the target folder was read and every finding re-checked against current source; the old "get_storage_status uses air temperature" item was dropped as resolved, and the rest were re-confirmed with updated line numbers.

## Queries used (grep patterns, scoped to src/farmbench or lat.md)

- `siloHeatingRisk|siloHeatingRiskLots|siloHeatingLossBu|SILO_HEATING`
- `SILO_HEATING_GRAIN_THRESHOLDS|SILO_HEATING_OILSEED_THRESHOLDS|SILO_HEATING_EVENT_PROPOSAL`
- `grainTemperatureC|binTemperatureC|PROVISIONAL_WARM_GRAIN_TEMP_C`
- `wetHoldingHours|wetHoldingLimitHours|advanceWetHoldingClocks`
- `withAerationMetadata|aerateGrainLot|clearWetClockIfDry`
- `storageQualityAtBinEntry|handlingClass`
- `counterfactual` (runner and validity)

## Verified

- Two gates exist and are selected by the oilseed flag (`src/farmbench/engine/storage-logistics.ts:1029-1078`), and the readout passes the lot-level oilseed flag when a storage record exists (`src/farmbench/engine/drying.ts:1776`, `1800`).
- The Night pass debits quantity and value, ages the grade and posts a balanced realized `heating` loss, with a matching notice (`src/farmbench/engine/market-system.ts:664-790`).
- `grainTemperatureC` is written only by aeration and bin entry; readers fall back to 25 C (20 C at the sale gate) (`src/farmbench/engine/storage-logistics.ts:93-113`; `src/farmbench/engine/bin-entry.ts:208-240`; `src/farmbench/engine/market-system.ts:573`, `670`; `src/farmbench/engine/food-safety.ts:278-281`).
- `storageQuality.handlingClass` is stamped at bin entry/move only (`src/farmbench/tools/registry/storage.ts:375-398`, `1918-1922`, `2515-2520`).
- The observation storage slice lists only stored lots (`src/farmbench/engine/observe-views-slices.ts:159`) while the Night pass also shrinks unstored wet lots (`src/farmbench/engine/market-system.ts:600-650`).
- The `silo_heating` event is a proposal constant absent from the events catalog, and `siloHeatingRiskLots` has no production caller (`src/farmbench/engine/storage-logistics.ts:1080-1144`; `src/farmbench/catalog/data/events/events.json`).
- `get_storage_status` now uses each lot's recorded temperature or the labelled provisional, not air temperature (`src/farmbench/tools/registry/observability.ts:276-298`).
- Aeration lowers moisture toward equilibrium, charges fan hours and stamps the air temperature (`src/farmbench/engine/drying.ts:2140-2230`).
- The structure `wetHolding` summary is a has-limit flag (`src/farmbench/engine/observe-views-slices.ts:151-154`).
- No silo-heating counterfactual lens is committed (`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-1522`).

## Not verified

- No 365-day run, no aerated-vs-unaerated counterfactual, no measured bushel or profit delta.
- Real-world calibration of the 0.2%/night loss rate or the oilseed gate (both marked estimate/low/provisional).
- Whether a bin temperature would ever be recorded without an explicit aeration/entry action.

## Evidence summary

Heating is a real, priced, balanced Night loss with a matching notice and a working mitigation path. The remaining defects are the pre-bin oilseed gate, the missing staged-lot readout, the weather-blind grain temperature, the dead event proposal and the duplicated temperature assumption. Verdict: Partial.
