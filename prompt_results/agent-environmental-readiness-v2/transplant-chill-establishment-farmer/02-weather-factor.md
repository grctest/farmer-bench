# Stage 2 — Weather factor

## Scope

Does `transplantWeatherFactor` derive establishment from the seeded night cold, not a caller bonus?

## What works

- The factor is a pure function of the seeded night minimum (`src/farmbench/engine/transplants.ts#weatherFactorForNightMin`): `0.9` at or below 0 °C, `0.95` at `(0, 5]`, `1` above 5 °C. `transplantWeatherFactor` calls `weatherForRunDay({seed, day, yearIndex}).tMinC`; `transplantEstablishmentPreview` uses the same step.
- No caller can supply a bonus: `transplantWeatherFactor(seed, day, yearIndex)` has no bonus parameter, and `useTransplantBatch(state, fieldId, batchId, clock, seed)` computes `effectiveFactor = transplantHealthPopulationFactor(batch) × weatherFactor`. The persisted `transplantBonusPct` is derived as `profile.establishmentBonusPct × effectiveFactor` and then merged into the field/order.
- Probe result (seed 1): the step table is exact; the 365-day distribution is `0.9: 123 days`, `0.95: 41 days`, `1: 201 days`; `transplantWeatherFactor` matches `transplantEstablishmentPreview` on all 365 days (`previewMatchesExportedFactorDays: 365`).
- Examples: `tMinC -1.3 → 0.9`; day 2 `0.4 → 0.95`; day 32 `5.2 → 1`.

## What is broken or missing

- **Regime / live-climate mismatch (the caveat from the prompt remains).** `weatherForRunDay` and `transplantEstablishmentPreview` are called without `state.climate` or `climateCatalog`. `resolveWeatherForDay` therefore falls back to `climateRegimeForYear(seed, yearIndex, undefined)`. On seed 1 year 0 that returns `drought`, while the persisted climate record created by the climate tick is `neutral` (`persistedTemperatureDeltaC: 0`, `severity: 0.775`). The preview's `tMinC` is 0.5 °C warmer; the factor disagrees with the live persisted weather on **18 of 365 days** (e.g. day 2: preview `0.4 → 0.95` vs live `-0.1 → 0.9`; day 32: preview `5.2 → 1` vs live `4.7 → 0.95`). Settlement at hand-off uses the preview value, so it banks a factor that does not match the field's actual night minimum.
- **Field microclimate ignored.** `transplantEstablishmentPreview` uses regional `weatherForRunDay` rather than `weatherForField(...profile)`; `probe-weather-factor.seed1.out` shows a factor disagreement on **19 of 365 days** for F-001's microclimate (e.g. day 15 preview `0.1 → 0.95`, field `-0.8 → 0.9`). A frost-pocket field is under-priced and a protected destination gains no chill buffer.
- **Third weather path in the frost gate.** `plantingFrostAssessment` in `src/farmbench/tools/registry-work-order-planting.ts` reads raw `dailyWeather(seed, day).tMinC`, not the regime-resolved value. On seed 1 it agrees with persisted neutral weather (raw == persisted), but on another regime/year it is a third, independent estimate; the forecast shown on the card can disagree with the gate that actually blocks the order.
- **Whole-percent bonus rounding erases the weather leg.** `useTransplantBatch` computes `Math.round(profile.establishmentBonusPct * 100 * effectiveHealthFactor) / 100`. For pumpkin and sugar-beet (2% base) both 0.9 and 0.95 round back to 2%; dry bean is 2% warm vs 1% cold; potato/sunflower are 3% warm vs 2% cold. The "0.9/0.95" weather effect does not reach the bonus for several crops except by a coarse 1-point jump.
- **`transplantWeatherFactor` has no production caller.** It is exported and tested, but production calls `transplantEstablishmentPreview` (same formula). A future edit to one could silently diverge from the other.

## Evidence

- `probes/probe-weather-factor.seed1.out`: distribution, threshold samples, `previewMatchesExportedFactorDays: 365`, 18-day persisted-climate mismatch, 19-day field-microclimate mismatch, day-1 comparison (`preview -1.3` vs `weatherForStateRead -1.8`).
- Source: `src/farmbench/engine/transplants.ts` (`weatherFactorForNightMin`, `transplantWeatherFactor`, `transplantEstablishmentPreview`, `useTransplantBatch`), `src/farmbench/engine/weather.ts` (`weatherForRunDay`, `weatherForStateRead`, `weatherForField`, `applyClimateRegime`, `climateRegimeForYear`), `src/farmbench/tools/registry-work-order-planting.ts` (`plantingFrostAssessment`).

## Fixes

1. Thread the persisted `state.climate`/catalog and the field profile into the preview and settlement: resolve one `weatherForField` value with `weatherForStateRead`'s climate object and use it for the card, the frost gate and `useTransplantBatch`.
2. Make `plantingFrostAssessment` use the same resolver (remove the raw `dailyWeather` call) so the gate and preview cannot disagree.
3. Keep the factor as basis points (`Math.round(bonus * 10_000 * effectiveHealthFactor) / 10_000`) and let the shared cap apply, rather than rounding to whole percent.
4. Collapse `transplantWeatherFactor` into `transplantEstablishmentPreview` (or delegate one to the other) so there is a single authority.
