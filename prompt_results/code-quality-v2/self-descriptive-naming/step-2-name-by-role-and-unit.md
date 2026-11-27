# Step 2 — Name by role and unit

The glossary (`lat.md/glossary.md`) and `lat.md/core-primitives.md` require domain vocabulary and explicit units (`KgHa`, `Mm`, `Pct`, `Cents`). The following names either drop their scale or use a unit-free noun where a role/scale qualifier is needed.

## N-01 — `ImageryValues` indices (High, open)

Current declaration and production truth:

```ts
// imagery.ts:54-58
/** Noisy, bounded per-index reading derived from field truth. */
export interface ImageryValues {
  readonly vigour: number;
  readonly moisture: number;
  readonly nitrogen: number;
}

// imagery.ts:165-169
const truth: ImageryValues = {
  vigour: Math.max(0, Math.min(1, field.cropStand?.cumulativeQuality ?? 0)),
  moisture: Math.max(0, Math.min(1, field.soil.waterMm / 100)),
  nitrogen: Math.max(0, Math.min(1, field.soil.nitrateNitrogenKgHa / 100)),
};
```

All three are dimensionless `0..1` indices (the `clamp` at `imagery.ts:171-172` reinforces `[0,1]`), yet `moisture` elsewhere in the codebase means `soil.waterMm` or `relativeHumidityPct`. They are consumed as multipliers at `imagery.ts:245,247`:

```ts
Math.round((1.1 - order.values.nitrogen * 0.4) * 1000) / 1000,
Math.round((1.2 - order.values.moisture * 0.5) * 1000) / 1000,
```

Proposed text-only rename: `vigour` → `vigourIndex`, `moisture` → `moistureIndex`, `nitrogen` → `nitrogenIndex` at declaration, both literals, and the advice reads. Keep the persisted JSON keys unchanged via an explicit boundary mapping unless a state migration is authorized (see [step-5](step-5-complete-the-rename.md)). Be careful not to imply `Pct`: `0..1` is a fraction, not `0..100`.

## N-05 — Wood lactation exponents (Medium, open)

```ts
// calibrated-livestock.ts:146-156
const b = 0.2;
const c = 0.0035;
const peakDay = b / c;
const shapeAtPeak = peakDay ** b * Math.exp(-c * peakDay);
const shape = dayInMilk ** b * Math.exp(-c * dayInMilk);
```

`b`/`c` are shape/decay parameters of `Y(t) = a·t^b·e^(-c·t)`, not arbitrary coefficients. Proposed: `woodShapeB` and `woodDecayC`, with the existing comment extended to state that changing either re-targets the calibrated peak (days 50–60).

## N-08 — Regression slope locals (Medium, open)

`livestock-depth.ts:45-60` uses `n`, `num`, `den`; `livestock-reserves.ts:741-746` computes the same statistic with `numerator`/`denominator`. Proposed: `entryCount`, `covarianceNumerator`, `varianceDenominator` in both modules, making the two implementations name-identical.

## N-10 — `done` used for a Set and a fraction (Low, open)

- `emergency-response.ts:213` `done` is a `Set` of completed action ids → `completedActionIds`.
- `work-orders.ts:875` `done` is a `0..1` completion fraction → `zoneCompletionFraction` (unit/scale made explicit).

## Verified unit-bearing reference style (no action)

`src/farmbench/core/money.ts#Money` is a branded integer-cents type with `moneyFromCents`/`formatCents`; `src/farmbench/core/units.ts` pairs each conversion with unit-bearing names (`bushelsToKilograms`, `acresToHectares`, `celsiusDaysToFahrenheitDays`, `toScaledInteger`) over `CANONICAL_UNITS`. The now-renamed `scoring.ts` sufficiency ratios and `soilQualityFactor` are the local model for N-01/N-08.
