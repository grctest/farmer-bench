# Stage 3 — Best and worst conditions

**Stage verdict: Fully functional for stored grain quality; the daily condition model changes persisted bushels and grade.**

## Evidence matrix

| Condition | Mechanic | Source | Evidence |
|---|---|---|---|
| dry/cool/aerated ~13–15 % best | `safeStorageMoisture` (max from `grain-handling.json`), `aerationEquilibriumMoisturePct` | `drying.ts:414`, `:1278` | source-verified |
| warm/wet worst | `mycotoxinRiskIndex` (moisture/warmth/hours) and `siloHeatingRisk` (>20 %/>20 °C/>24 h) | `drying.ts:1323`; `storage-logistics.ts:1202` | source-verified |
| dirty/unprepped worst | `binPrepSpoilageMultiplier` 1.0 unprepped vs 0.6/0.45 | `storage-logistics.ts:837-868`, `market-system.ts:644` | source-verified |
| mixing >2 pt | `binMixingDecision` refusal at store/move; `binMixingSpoilageShare` at Night | `storage-logistics.ts:1331`, `:1380`; `drying.ts:729` | source-verified |
| failed/storm-damaged structure | `failedStorageSpoilageFactor` (1.25×) + condition loss | `infrastructure-assets.ts:1387`, `:1495` | source-verified |
| wet-holding clock | `advanceWetHoldingClocks` + wet-bin loss at Night | `storage-logistics.ts:959`; `market-system.ts:548`; `drying.ts:748` | source-verified |
| observation publishes moisture/temp/prep/next tool | `grainStorageView` prepFreshDaysRemaining + riskSummary; `get_storage_status` moisture/equilibrium/heating | `observe-views-slices.ts:205-300`; `observability.ts:247-340` | source-verified |
| observed grain temperature is the persisted reading except 25 °C fallback | yes | `market-system.ts:680`, `:1022` | source-verified (F-05) |

## Trace

| Link | Symbol |
|---|---|
| Public reads | `get_storage_status`, `manage_storage action=estimate`, observation `storage` slice |
| Handler | `estimateStorage` (`storage.ts:2307`); `getStorageStatus` (`observability.ts:245`) |
| Engine | `mycotoxinRiskIndex`, `aerationEquilibriumMoisturePct`, `siloHeatingRisk`, `binMixingSpoilageShare` |
| Night caller | `market-system.ts` `applyNight` (shrink at `:640-780`), `advanceWetHoldingClocks` at `:548` |
| Persisted | `lot.moisturePct`, `grainTemperatureC`, `wetHoldingHours`, `grade`, `storageQuality`, `coStoredMateRiskIndexes` |
| Observation | threshold "sample" at `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50`; `storage:aeration:<lot>` alert (`observe-alerts.ts:3409`) |
| Gap | the 25 °C fallback weakens the "warm" side of the model (`F-05`) |

## Notes

- `safeStorageMoisture` is enforced by tool gates (store/dry destination), not by
  an independent sale gate; a lot stored wet is priced by the wet clock instead.
- `get_storage_status` labels the temperature source
  (`provisional_assumption` vs `lot_reading`), so the fallback is disclosed.
