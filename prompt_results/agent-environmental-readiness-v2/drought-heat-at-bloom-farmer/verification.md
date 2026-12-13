# Verification - drought and heat at bloom

Source-only verification of the symbols the prompt names. No app, dispatcher
probe or model provider was run.

| Prompt symbol | Status | Evidence |
| --- | --- | --- |
| `weather.ts#applyClimateRegime` | Live mutation, but not the live regime path | 1354-1410 scales temp/precip/ET0/solar/wind and recomputes humidity with a seed; `weatherForStateRead` calls `applyClimateRegimeState` (1927-1980) when a persisted regime exists (1995-2015) |
| `agronomy.ts#createAgronomySystem` | Applied | Calls `evaluateCropKillGates` with `droughtActive`, `heatGroup`, `floweringHotDays`, `domeLossPerDay` (1813-1873); folds `floweringHeatFactor` into quality (1983) |
| `timing-curves.ts#floweringHeatFactor` | Live wrapper | 275-290 delegates to `floweringHeatYieldFactor('corn', ...)` |
| `timing-curves.ts#floweringHeatYieldFactor` | Live | 699-728; per-crop rules 624-696; consumed by kill gates 174-193 |
| `calibrated-weather.ts#CALIBRATED_EXTREMES` | Metadata | 315-...; declared triggers vs live bands are split by `extremeTriggerBasis` (413) and `aspirationalExtremeIds` (430) |
| Drought/heat -> apiary honey gain | Drought yes, heat no | `droughtDesiccationFactor` in `forageIndex` (`apiary-quality.ts` 106-110, 435) feeds `forageWeather` (`bees.ts` 1295-1318); no heat term |
| Drought/heat -> pollination settlement | Drought yes, heat no | `bees.ts` 1728-1749 uses `forageIndex` with `droughtSeverity`; no heat factor |
| `observe.ts#buildObservation` risk surface | Partial | flowering heat alert (`observe-alerts.ts` 1263-1271); no apiary heat/drought alert |
| `input-schema-fallbacks.*` | Present | `manage_bees` carries `tMaxC`, `tMinC`, `blooming`, `smokeIndex`, `precipMm`, `windMs`; heat/drought are state-derived, not caller-settable |

## Prompt-claim checks

- "35 C corn flowering-heat threshold": current source has corn `thresholdC:
  32` and `minimumHotDays: 1` (`timing-curves.ts` 627-633). The caveat is
  stale for this tree.
- "five-day streak addressed by the heat-threshold split": confirmed -
  `HEAT_DOME_REQUIRED_HOT_DAYS` is documented as dome-arming only
  (`events.ts` 530-536) and the crop gate reads
  `floweringHeatMinimumHotDays` (`crop-kill-gates.ts` 92-97, 163).
- "drought desiccation floors at 0.30/0.44": `droughtDesiccationFactor` floors
  at 0 (`apiary-quality.ts` 109); the 0.30 is the bloom dearth floor and 0.44
  is consistent with other forage factor products. The desiccation term itself
  can reach 0 at severity 0.8.
