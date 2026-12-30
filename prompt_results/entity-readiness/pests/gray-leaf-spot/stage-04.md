# Stage 4 — Live settlement path

## Scope

Verify the pressure actually reaches persisted crop/zone quality or yield for gray leaf spot.

## Trace

1. `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:2000-2108`) computes `infectionPressure` and returns it with `recentFungicide ? 0.3 : 1` applied.
2. Whole-field agronomy (`src/farmbench/engine/agronomy.ts:1640-1650, 2013`) writes `infectionPressure` and `leafWetnessHours` onto `field.cropStand` via `withStandTelemetry` (`crop-zones.ts:1933-1950`).
3. `fieldPestQuality` (`agronomy.ts:1047-1135`) receives `diseaseFactor = ... × (1 + 0.5 × infectionPressure)` and divides quality by it (`withDisease`), persisting the reduced `pestQuality` into `cumulativeQuality`.
4. Night stamps `field.cropQuality.settledPestProfileId` (`agronomy.ts:2105-2113`).
5. Harvest completion (`src/farmbench/engine/crop-completion-harvest.ts:1258-1284`) reads `stand.infectionPressure`, selects the disease profile, computes `diseaseFactor = diseaseSeverityYieldFactor(pressure, maxYieldLossPct)`, and sets `grade` (`'US No. 2'` when `diseaseFactor < 0.92`) and `valueCentsPerUnit = base × settledValueFactor` (`:1550`).
6. The lot is written with `pestEconomics` (`:1560-1564`) and sold through the lot grade/value at every outlet (`markets.ts:844-940`, `market-sale-paths.ts:814`).

## Verified gaps

- **Zoned path (GLS-02):** `settleZonedHarvest` (`crop-zone-commit.ts:395, 632-650`) reads `zone.cropStand.infectionPressure`, but agronomy never writes `infectionPressure`/`leafWetnessHours` to zone stands (`withStandTelemetry` only patches the whole-field `cropStand`; the zone `qualityForZone` passes `diseaseFactor = 1`). A management-zone corn field harvests with zero gray leaf spot pressure.
- **Wrong persisted profile (GLS-01):** `settledPestProfileId` is the max-pressure guild from `pestPressureComponents` (weeds-dominated) plus `infectionPressure`; on a dry night this stamps `waterhemp`. At harvest the persisted id wins in `profileForCropState` regardless of guild, so the disease branch falls back to the default 0.25 loss cap and the non-disease `pestValueFactor` is applied on top of the disease loss.
- **Weather wash (GLS-06):** `cropWeatherStress` reduces disease pressure by 0.3 for any completed fungicide in the last 21 days (`sprayControlRecently`), regardless of the `washoffFactor` computed in `crop-operations.ts:1109`.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| `advancePestPressure` called from agronomy | pass | `agronomy.ts:966` inside `pestPressureComponents`; live via `fieldPestQuality` |
| `diseaseInfectionPressure` via `crop-zones` | pass | `crop-zones.ts:2086` |
| Reaches persisted stand/crop state | pass (whole field) | `agronomy.ts:2013, 2111` |
| Reaches zoned stand | **fail** | zone telemetry never writes it (GLS-02) |
| Reaches harvested lot value/grade | pass (whole field) | `crop-completion-harvest.ts:1276-1284, 1550` |
| `sclerotiniaDiseasePressure` in harvest | n/a for corn | profile host crops are dry_bean/sunflower |
| Settlement is not just advisory | pass | `pestSettlementEconomics` booked on the lot |

## Status

- Evidence class: `source-verified` only; runtime not probed.
- Outcome: **Partially functional** — the whole-field path is genuinely live; the zoned path drops the disease and the persisted profile can corrupt the whole-field price.
