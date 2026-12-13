# Stage 4 - Infection pressure

**Contract:** do wetness hours convert into disease infection pressure on the stand?

**Result:** yes, at source level. Wetness, degree days, stage-based canopy susceptibility and
inoculum combine into a bounded infection pressure that is persisted on the stand and priced into
quality, yield and grade. Two defects remain: the persisted value latches (HL-05) and the per-zone
disease level is not fed by this chain (HL-10). No runtime probe was run.

## Source chain

- `diseaseInfectionPressure` (`src/farmbench/engine/pests.ts:869-902`):
  `thermal = min(1, gdd/threshold)`, `wetness = clamp((wetHours - 0.5*threshold)/threshold)`,
  `canopy` (caller), `inoculum` (caller); result
  `thermal * wetness * canopy * (0.6 + 0.4*inoculum)`, clamped 0..1. It throws for a non-disease
  profile and for invalid degree days/wetness.
- `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1861-1972`) selects the disease profile
  through `profileForCropState` (`crop-zones.ts:1928-1937`), maps stage to canopy susceptibility
  (`CANOPY_SUSCEPTIBILITY_BY_STAGE`, `crop-zones.ts:1850-1858`), derives inoculum from same-crop
  field history (`crop-zones.ts:1953-1958`), and multiplies by 0.3 when a completed fungicide is
  within 21 days (`recentFungicide` via `sprayControlRecently`, `crop-zones.ts:1938-1943`,
  `1975-2009`).
- Persistence: `agronomy.ts:1934-1936` writes `infectionPressure`/`leafWetnessHours` onto the stand
  through `withStandTelemetry` (`crop-zones.ts:1817-1828`).
- Settlement: `pestPressureComponents` (`agronomy.ts:1622-1634`) and `settledProfile`
  (`agronomy.ts:1635-1650`) choose the profile with `disease: max(component, infectionPressure)`;
  `fieldPestQuality` (`agronomy.ts:1663-1706`) receives
  `diseaseFactor = greenhouseFactor * (1 + 0.5 * infectionPressure)` (`agronomy.ts:1694-1701`).
  `fieldPestQuality` (`agronomy.ts:994-1081`) divides quality by that factor through `withDisease`
  (`agronomy.ts:1030-1031`).
- Harvest: `crop-completion-harvest.ts:936-1069` prices wheat/barley head blight, potato blight,
  corn/soybean leaf disease and dry-bean/sunflower Sclerotinia from the persisted stand pressure;
  `crop-zone-commit.ts:516-533` repeats the wheat/barley fusarium path for zoned stands.
  `diseaseSeverityYieldFactor` is the shared loss curve (`src/farmbench/engine/yield.ts:453-466`).

## What works

- The chain is live and stage-gated: pressure exists only inside a profile's susceptible stages and
  scales with canopy closure, so a seedling is not charged a flowering-canopy infection.
- Fungicide suppression is real: a completed spray cuts derived pressure to 30% for 21 days and also
  resets `fieldPestQuality` through `recentlySprayed` (`agronomy.ts:1044-1061`).
- Pressure is consequential, not cosmetic: it reduces daily quality (which lowers realized yield via
  `cumulativeQuality`) and it prices grade/value at harvest for six crop families
  (`crop-completion-harvest.ts:1024-1028`, `1251-1268`, `1355`).

## What is broken or missing

1. **HL-05 - stale pressure.** Because telemetry is written only when pressure > 0
   (`agronomy.ts:1934`), a dry spell leaves the last wet-day pressure on the stand. The harvest
   readers (`crop-completion-harvest.ts:948-1028`) and the scout treatment decision
   (`field-work-advisory.ts:164-172`) then use a value that no longer reflects the weather. This
   overstates disease loss and over-triggers "treat" advice.
2. **HL-10 - zonal disease pressure is disconnected.** `ZoneWithCrop.diseaseLevel`
   (`src/farmbench/engine/state/realism-contracts.ts:26`) is only spread zone-to-zone by
   `applySpilloverProducer` (`crop-zone-commit.ts:1674-1716`) from whatever value a zone already
   carries. `cropWeatherStress` writes `infectionPressure` on the whole-field stand, never on zones,
   and no producer seeds `diseaseLevel` from it. Zone-scoped scouting
   (`field-work.ts:754-761`) and zone rows (`observability.ts:1349`) therefore read 0/null for
   humidity-driven disease. The grid tick only aggregates existing zone values
   (`spatial/grid-tick.ts:692`).
3. **Double charge on the same pressure.** In-season `pestQuality` lowers `cumulativeQuality` (and
   therefore harvested quantity; `phenology.ts:701-726`) and the harvest path then multiplies the
   lot price by the disease factor from the same `infectionPressure`
   (`crop-completion-harvest.ts:1024`, `1251-1268`, `1355`). This may be intended (yield vs grade),
   but it is undocumented and untested as two distinct charges.
4. **Calibration is thin.** `maxYieldLossPct` bands and the 0.6/0.4 inoculum blend are provisional
   extension magnitudes (`pests.ts` profile comments). No calibration artifact ties them to Iowa
   disease losses.

## Fix

- HL-05: write the telemetry pair unconditionally (see `03-leaf-wetness.md`).
- HL-10: in `cropWeatherStress` (or the zone commit), write the stand `infectionPressure` into each
  zone's `diseaseLevel` scaled by the zone's share, so `scout_field zoneId` and `get_field_status`
  zone rows see it; keep `spreadPestZoneToZone` as the spatial kernel on top.
- Document in `fieldPestQuality` that `diseaseFactor` is a grade/price charge distinct from the
  daily quantity charge, or fold one into the other with a single published factor.

## Regression scenarios

- **Positive:** after three dry days following a wet week, `stand.infectionPressure` is 0 (or the
  recomputed dry value), the harvest disease factor is 1.0, and a zone-scoped scout on a stand with
  infection pressure 0.4 reports a non-zero zone disease level.
- **Negative:** a field with no disease profile keeps zone `diseaseLevel` at 0 and its zone rows
  hash identically to today; the existing zone spillover kernel output is unchanged for zones that
  already carry a value.
