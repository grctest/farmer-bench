# Stage 2 - Weather-driven mineralization

## What works (source-verified)

- `src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa` prices
  mineralisation from active organic N at a 0.005/day base rate, a temperature
  factor `min(2.5, 2^((T-20)/10))`, and a water factor that is zero below
  wilting point, rises linearly to field capacity and falls above it. It
  returns zero at or below 0 C.
- `updateSoilWithFlux` moves the mineralised N from `activeOrganicNitrogenKgHa`
  into `ammoniumNitrogenKgHa` and `nitrogenKgHa`, and records it in
  `nitrogenProcessLedger` via `postNitrogenProcessFlux`.
- Warm, wet days therefore do release N, and the transfer is mass-balanced.

## Gaps for an agent

- **Daily rate, quarter-day tick.** `updateSoilWithFlux` is called by the
  agronomy pass once per phase (`src/farmbench/engine/agronomy-field-weather.ts`
  line 317, `hours: 6`), but the mineralisation call passes no elapsed time, so
  the full daily rate applies four times a day (High; see findings F1).
- Organic-matter mineralisation in the crop uptake path adds
  `(OM% - 3) * 0.125 kg/ha/tick` (`lat.md/crop-operations.md#Nutrient uptake and settlement`),
  which is also a per-tick figure rather than a per-day one - the docs call it
  per tick, so this one is documented, but it compounds with the 4x above.

## Verdict

**Functional** (real pool transfer) with a **rate-scaling defect**.
