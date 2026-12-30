# Stage 2 — Pressure and infection model

## Scope

`pestDegreeDaysForDay`, `leafWetnessHours` and `diseaseInfectionPressure` produce a seeded, bounded pressure for `corn_rootworm` on `corn` / `corn_early`. For an insect, the live path is `advancePestPressure` from `pestPressureComponents`; `diseaseInfectionPressure` rejects non-disease profiles by design.

## Evidence matrix

| Gate | Detail | Evidence |
|---|---|---|
| Exposed | `pestDegreeDaysForDay` (mean, capped at upper, clamped at base) | `pests.ts:882-907` | `source-verified` |
| Exposed | `leafWetnessHours`: `rain = min(24, precip*2.5)`, `dew = min(10, max(0,12-tMin)/100*humidityPct*1.5)`, `max(rain,dew)` clamped 0..24 | `pests.ts:910-935` | `source-verified` |
| Exposed | `diseaseInfectionPressure = thermal * wetness * canopy * (0.6 + 0.4*inoculum)`, `thermal = pestDegreeDayShare`, wet threshold default 12; throws `TypeError` for non-disease (`corn_rootworm` is insect) | `pests.ts:1002-1037` | `source-verified` |
| Exposed | `advancePestPressure` bounded to 0..1 with ±0.25/day max accrual | `pests.ts:87-115`, constants `pests.ts:21-24` | `source-verified` |
| Reachable | `agronomy.ts#pestPressureComponents` calls `advancePestPressure` from a fixed seed `{weeds:0.1, insects:0.08, disease:0.05}` plus one day's growth; used by `fieldPestQuality`, `scout_field`, `scouting.ts#scoutingTruth`, `pestObservationAlerts` | `agronomy.ts:915-1033`; `agronomy.ts:1116`; `field-work.ts:761`; `scouting.ts:61-90` | `source-verified` |
| Effective | `fieldPestQuality` = `max(floor, 1 - maxPressure)` where `floor = 1 - maxYieldLossPct` (0.75) plus outbreak | `agronomy.ts:1047-1135`; `pests.ts:278-293` | `source-verified` |
| Seeded | `seed`/`fieldId` hash only feeds `untreatedWeedGrowth`; `untreatedInsectGrowth` is a function of `day` and `daysPlanted` only, and the live whole-field call passes `{degreeDays}` without `weather` | `agronomy.ts:941-1013`; `agronomy.ts:1789` | `source-verified` |
| Parity | zoned path passes `{weather}` and no `degreeDays`, so the 550-DD share is dropped | `agronomy.ts:2286` vs `agronomy.ts:1789` | `source-verified` (defect) |

## Trace

1. Whole-field: `pestPressureComponents(seed, day, fieldId, cropId, 0, undefined, undefined, { weather })` picks the daily pressure components and feeds `profileForCropState` (`agronomy.ts:1688-1720`).
2. `fieldPestQuality` re-runs `pestPressureComponents` with the selected profile, the stage and `{ degreeDays: stand.gddAccrued }`, then `pestQuality(pressure)` = `1 - maxPressure` (`agronomy.ts:1125-1130`).
3. With `degreeDays` present, `pestPressureComponents` multiplies the guild pressure by `pestDegreeDayShare(profile, degreeDays)` (rootworm: `gddAccrued / 550`). This is the live 550-DD gate.
4. `corn_rootworm` has no leaf-wetness requirement; `leafWetnessHours`/`diseaseInfectionPressure` are not on its live path (calling `diseaseInfectionPressure` with the insect profile throws, as designed).
5. Bounded: `advancePestPressure` clamps to 0..1 and limits daily accrual to ±0.25.
6. Persisted: `cropQuality.pestQuality` (agronomy `2066`), `cropQuality.settledPestProfileId` on Night (`agronomy:2105-2112`), and `cropStand.cumulativeQuality` (phenology `867`).

## Verdict

**Partially functional (source-verified).** The live bounded path exists. The degree-day gate is applied on the whole-field path but dropped on the zoned path (F-01), and insect growth is not seed/field-varied by the hash (F-05).

## Findings

- F-01 (Medium): whole-field vs zoned pressure options diverge (degree-day share vs weather).
- F-05 (Low): insect pressure growth ignores the seed/field hash.
