# Step 2 — Name by role and unit

Spec §3.2 asks for domain-precise names carrying units or scope (`moisturePct`, `deliveryWindowDays`, `navCents`) and alignment with `lat.md/glossary.md`. The codebase already demonstrates the target style widely — `navCents`, `profitCents`, `nitrogenKgHa`, `waterMm`, `tMinC`, `precipMm`, `windMs`, `relativeHumidityPct`, `daysOpen`, `projectedCalvingIntervalDays`, `costCentsPerCwt` — so the proposals below extend an existing dialect rather than inventing one.

## Verified source reality

### NAV soil factor: ratios, not nutrients (F-01)

`src/farmbench/engine/scoring.ts:275-309`:

```ts
const n = bounded(soil.nitrogenKgHa, 0, 3 * SOIL_N_REFERENCE_KG_HA,
                  SOIL_N_REFERENCE_KG_HA) / SOIL_N_REFERENCE_KG_HA;
const p = /* phosphorusKgHa */ ...
const k = /* potassiumKgHa */ ...
const factor = Math.max(0.5, Math.min(1.1, ((n + p + k) / 3) * compaction * stone));
```

Each variable is a dimensionless sufficiency ratio centred on 1.0 (default `SOIL_*_REFERENCE_KG_HA`). The same function already names its money accumulator `soilQualityCents` (`:275`) and its other modifiers `compaction`, `stone` — so the three abbreviations are the outliers. Proposed: `nitrogenSufficiencyRatio`, `phosphorusSufficiencyRatio`, `potassiumSufficiencyRatio`; optionally rename local `factor` to `soilQualityFactor` to state what it feeds. Call sites are local (`:305`) — no export or API change.

### Imagery readings: 0..1 indices, not percentages (F-02)

`src/farmbench/engine/imagery.ts:54-59` declares:

```ts
export interface ImageryValues {
  readonly vigour: number;
  readonly moisture: number;
  readonly nitrogen: number;
}
```

Production construction at `:128-149` proves the scale:

```ts
const truth: ImageryValues = {
  vigour: Math.max(0, Math.min(1, field.cropStand?.cumulativeQuality ?? 0)),
  moisture: Math.max(0, Math.min(1, field.soil.waterMm / 100)),
  nitrogen: Math.max(0, Math.min(1, field.soil.nitrateNitrogenKgHa / 100)),
};
const clamp = (value: number): number =>
  Math.round(Math.max(0, Math.min(1, value)) * 1000) / 1000;
```

Consumption at `:205-212` (`imageryAdvice`) multiplies them as factors (`1.1 - nitrogen * 0.4`, `1.2 - moisture * 0.5`), and `applyImageryPrescription` (`:215+`) writes those multipliers through `setVariableIrrigation`. The key list in `src/farmbench/engine/state/invariants-extra.ts:1285` enumerates `'vigour'` as a persisted key.

Proposed names: `vigourIndex`, `moistureIndex`, `nitrogenIndex` (all explicitly `0..1` in the interface doc), and rename `ImageryValues` to `ImageryIndexReadings` if a full rename is acceptable; keep the persisted JSON keys unchanged unless a migration is deliberately chosen — see [step-5-complete-the-rename.md](step-5-complete-the-rename.md).

### Wood lactation shape parameters (F-07)

`src/farmbench/engine/calibrated-livestock.ts:138-156` documents `Y(t) = a * t^b * e^(-c*t)` then uses `b` and `c`. Proposed: `peakShapeB` / `decayShapeC` (or `woodShapeB` / `woodDecayC`). These are local consts; the only callers are inside the same function (`peakDay = b / c`, `shapeAtPeak`, `shape`).

## Names checked and found already correct

- `Money`, `moneyFromCents`, `formatCents`, `allocateMoney` — branded cents with explicit helpers (`core/money.ts:6-149`).
- `CANONICAL_UNITS`, `BUSHEL_WEIGHT_POUNDS`, `GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `acresToSquareMetres`, `bushelsToKilograms`, `celsiusDaysToFahrenheitDays` — unit-paired conversions (`core/units.ts:13-213`).
- `scoreFarmRun(... profitCents, profitable ...)`, `navCents`, `navBasis`, `FORCED_LIQUIDATION_HAIRCUTS` (`engine/scoring.ts:641-676`, `engine/facade.ts:299-323`).
- Observation weather slice: `tMinC`, `tMaxC`, `precipMm`, `et0Mm`, `solarMj`, `windMs`, `relativeHumidityPct` (`engine/observe.ts:806-814`).

## Rule to carry forward

When a number is a fraction of a reference, say `...Ratio` or `...Index0To1`; when it is a measured quantity, carry the unit (`...KgHa`, `...Cents`, `...Mm`); when it is a duration, carry the unit (`...Days`, `...Ticks`, `...Hours`). A rename that only swaps one adjective for another without stating scale is not a completion.
