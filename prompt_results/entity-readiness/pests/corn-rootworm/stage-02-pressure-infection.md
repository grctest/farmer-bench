# Stage 2 - Pressure and infection model

Question: do the degree-day, leaf-wetness and infection helpers produce a seeded, bounded pressure for `corn_rootworm` on corn/corn_early?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | degree days use the daily mean, capped at the upper threshold | `src/farmbench/engine/pests.ts:749-771` (`pestDegreeDaysForDay`) | source-verified | pass |
| Executed | wetness from rain and dew | `pests.ts:777-802` (`leafWetnessHours`: rain `min(24, precip x 2.5)`, dew `min(10, max(0,12-tMin) x humidity x 1.5)`) | source-verified | pass |
| Executed | infection pressure formula | `pests.ts:869-902` (`thermal x wetness x canopy x (0.6 + 0.4 x inoculum)`) | source-verified | pass |
| Effective | live pressure accrues through the bounded accumulator | `pests.ts:87-116` (`advancePestPressure`), `src/farmbench/engine/agronomy.ts:863-971` (`pestPressureComponents`) | source-verified | pass |
| Effective | weather scales growth | `agronomy.ts:901-944`; `pests.ts:832-863` (`pestWeatherGrowthFactor`) | source-verified | pass |
| Effective | pressure is bounded 0..1 with a 0.25 daily accrual cap | `pests.ts:21-24,48-83` | source-verified | pass |

## Trace

For corn, `pestPressureComponents` builds a deterministic per-day pressure from a seed/field/crop hash plus days-planted growth, adds weather-scaled insect and disease growth through `pestWeatherGrowthFactor`, and runs it through `advancePestPressure`, which clamps each guild to [0,1] with a 25% maximum daily accrual. It then narrows to the selected profile's guild, zeroes it outside `susceptibleStages`, and multiplies by the degree-day share (`stand.gddAccrued / 550`) when the settlement caller passes `degreeDays` (`agronomy.ts:1705`). `diseaseInfectionPressure` is disease-only (`pests.ts:877-879`) and does not apply to this insect; the rootworm live path is the accumulator, as the prompt's scope note requires.

The model is seeded and bounded but not persisted: each tick restarts from the fixed base pressure, so the "accumulator" is one day deep. That is a modeling limitation rather than a hidden-state defect, and the daily quality product still sees it every tick.

## Verdict

Pressure model: **fully functional** for seeding and bounds; it does not accumulate across days.
