# Stage 3 — GDD accumulation

Does each day add heat units from actual daily temperature, with the right base
and upper cutoff, rather than a flat calendar advance?

## What is supposed to happen

`lat.md/crops.md` → "Crop development": GDD is canonical Celsius-days from daily
min/max against the crop base temperature with an upper cutoff; it accrues only
while the field is trafficable and the thermal gate is open.

## What the code does

- `src/farmbench/engine/phenology.ts#gddForDay(baseTempC, tMinC, tMaxC, upperTempC, growingSeasonShiftDays)`
  computes the capped average method:
  `max(0, (min(tMax, upper) + max(tMin, base))/2 - base) * max(0, 1 + shift/100)`.
- `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` divides by 4 per tick and
  feeds `effectiveGddForDay`.
- `src/farmbench/engine/phenology.ts#effectiveGddForDay` multiplies thermal GDD
  by vernalization fraction, photoperiod factor, and `solarGddModifier`.
- Solar: `src/farmbench/engine/agronomy.ts#cropSolarForDay` returns
  `{ solarMj, baselineSolarMj, sensitivity }`; `solarGddModifier`
  (`phenology.ts:1103`) bounds the effect to `±sensitivity` (default 0.1, max
  0.25).
- Live agronomy passes `{ seed, solarMj: weather.solarMj }` at agronomy.ts:1334.

## What works

- Heat units come from the actual daily temperature record, not a calendar
  constant; the upper cutoff is applied.
- Solar genuinely modulates thermal time in the live path (the prompt notes
  `solarGddModifier` is now called), and it is bounded so a cloudy day cannot
  zero development.
- GDD accrual is gated on trafficability in `createAgronomySystem`, matching the
  doc's "cold or waterlogged field loses growing days".

## Gaps for an AI agent

- `growingSeasonShiftDays` scales thermal time by `1 + shift/100` uniformly and
  is opaque to the agent; a non-zero shift silently inflates/deflates every
  day's GDD (finding S-06).
- The solar baseline in the live path defaults to the annual Ames mean
  (`AMES_ANCHOR.solarMjPerM2PerDay`) rather than the day's clear-sky mean, so
  the modifier mostly encodes seasonal cloudiness, not the day's actual
  radiation anomaly. This is defensible but should be documented.
- Upper cutoff `upperTempC` is per-stand; if a crop has none it defaults to
  `Infinity`, which lets a heat spike over-credit GDD.

## Fix direction

- Expose `growingSeasonShiftDays` and the solar baseline used in the field
  status so the agent can audit the multiplier.
- Require a finite `upperTempC` for major crops.
