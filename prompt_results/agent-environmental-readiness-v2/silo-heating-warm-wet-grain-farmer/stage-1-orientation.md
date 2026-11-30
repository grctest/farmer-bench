# Stage 1 — Orientation

**Verdict: Mostly functional; the oilseed flag is missing from the published heating status.**

## Design intent

`lat.md/machinery-labor.md#Machinery, labor, and stores` covers storage assets and night effects. `lat.md/weather.md#Daily weather` supplies ambient warmth. `lat.md/environmental-systems.md#Environmental readiness integration` promises environmental effects are perceivable through `buildObservation`.

## What works

- [source-verified] `grainStorageRiskReadout` (`drying.ts:920-982`) publishes `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `siloHeatingRisk`, `nextDaySpoilagePct`, `sampleGradeSuspected` and a status enum including `'heating'`.
- [source-verified] The storage slice attaches that readout to each stored lot, including `enablingTool: 'manage_storage'` when heating (`observe-views-slices.ts:152-196`), and bins carry a `riskSummary.heating` roll-up (`:132-140`).
- [source-verified] `observe.ts:1201` types `siloHeatingRisk` on the observation, and `observe-alerts.ts:2253` maps the `SILO_HEATING` notice to the `manage_storage` enabling tool.

## What is broken or missing for the agent

- [source-verified] `grainStorageRiskReadout` calls `siloHeatingRisk(moisturePct, grainTemperatureC, hours)` **without** an `oilseed` argument (`drying.ts:945-947`), although the night debit passes `handlingClass === 'oilseed'` (`market-system.ts:411-416`) and `siloHeatingRiskLots` does too (`storage-logistics.ts:650-655`) (S-01).
- [runtime-probed] An oilseed lot at 16% moisture / 16 °C / 13 h is reported `siloHeatingRisk: false`, `status: 'wet_holding'` by the readout, while the night predicate with `oilseed = true` is `true` (threshold 15/15/12).
- [source-verified] Ambient warmth is not used in the night pass: `market-system.ts:342` hard-codes `PROVISIONAL_WARM_GRAIN_TEMP_C = 25`, so the readout temperature likewise defaults to `lot.grainTemperatureC ?? 25` (`observe-views-slices.ts:102,154`) (S-04).

## How to fix

- Thread `lot.storageQuality?.handlingClass === 'oilseed'` into `grainStorageRiskReadout` and its `preSaleStorageRiskView` callers, and publish the active gate with the flag (S-01).
- Replace the local 25 °C constant with the seeded field-weather temperature already available to the Night context (S-04).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Storage readout exposes moisture/temp/hours/flag but uses the grain gate for oilseed (High). Open lens-level caveats: High Observation readout uses grain gate for oilseed (see findings-and-fixes.md).
