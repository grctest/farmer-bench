# Stage 3 - Weather survival

Do `transplantWeatherFactor` and batch health reach stand population and quality, so a
weather-killed plug cannot become a full-value crop?

**Stage verdict: fully functional with one Low guard gap** (F102-02).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Batch health field | `TransplantBatchState.healthPct?: number` (`transplants.ts`) | source-verified | pass |
| Night health | `advanceTransplantNight` applies `-diseasePressure * 1.5` under a greenhouse climate or `+0.25` recovery, clamped `0..100` | source-verified | pass |
| Weather factor | `transplantWeatherFactor(seed, day, yearIndex)` returns `0.9` at `tMin <= 0`, `0.95` at `<= 5`, else `1` | source-verified | pass |
| Banked factor | `useTransplantBatch`: `effectiveHealthFactor = transplantHealthPopulationFactor(batch) * weatherFactor`; writes `transplantBonusPct` and (when != 1) `transplantHealthPct` | source-verified | pass |
| Stand population | crop completion reads `field.transplantHealthPct` and multiplies `planterPopulationFactor`, which feeds `yieldPopulationFactor` (`crop-completion.ts:920-935`) | source-verified | pass |
| Frost stand failure | a planting frost gate sets `frostStandFailed` and `failedStandRisk` (0.3 severe 0.65) after `frostOverride`; `planterPopulationFactor` applies `1 - failedStandRisk` (`water-rights.ts:1293`, `crop-completion.ts:924-932`) | source-verified | pass |
| Quality/bonus | establishment bonus is added to `seedQuality` (`crop-zone-commit.ts:839-846`; `crop-completion.ts:994-1000`) | source-verified | pass |
| Zero health | a batch with `healthPct: 0` is still consumable - `useTransplantBatch` does not reject it - producing a zero population factor and a fully paid work order (F102-02) | source-verified | **F102-02** |
| Observable | `transplantAlerts` marks health < 90 and < 60 with enabling tools; `manage_greenhouse status` publishes batch health | source-verified | pass |
| One-shot markers | `transplantHealthPct`/`transplantBonusPct` are cleared at completion (`crop-completion.ts:1210-1211,1231`) | source-verified | pass |

## Trace

- Engine: `transplantHealthPopulationFactor` (`transplants.ts:214`),
  `transplantWeatherFactor` (`:342`), `useTransplantBatch` (`:354`),
  `advanceTransplantNight` (`:432`).
- Completion: `crop-completion.ts` stand settlement; zone path `crop-zone-commit.ts`.
- Frost gate: `registry-work-order-planting.ts:1490-1524`; `water-rights.ts:1250-1305`.
- Persisted state: batch `healthPct`, field `transplantHealthPct`/`transplantBonusPct`.
- Observation: `transplantAlerts`, greenhouse status.

## Notes

- The weather factor is a small 0.9-1 multiplier; hard weather loss is modeled at
  planting (frost stand failure), not as batch death. Batch death comes from nursery
  disease pressure.
- Because health multiplies stand population, a killed plug yields a zero-population
  crop rather than a full-value one; F102-01 no longer reproduces.
