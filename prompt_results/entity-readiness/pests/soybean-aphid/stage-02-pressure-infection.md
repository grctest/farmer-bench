# Stage 2 - Pressure and infection model

Question: do the degree-day, leaf-wetness and infection helpers produce a seeded, bounded pressure for `soybean_aphid` on soybean?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | degree days from daily mean, capped | `src/farmbench/engine/pests.ts:749-771` | source-verified | pass |
| Executed | wetness helper | `pests.ts:777-802` | source-verified | pass |
| Executed | infection formula | `pests.ts:869-902` | source-verified | pass |
| Effective | live bounded pressure | `pests.ts:87-116`; `src/farmbench/engine/agronomy.ts:863-971` | source-verified | pass |
| Effective | weather-scaled growth | `agronomy.ts:901-944`; `pests.ts:832-863` | source-verified | pass |
| Effective | 0..1 cap, 0.25 accrual cap | `pests.ts:21-24,48-83` | source-verified | pass |

## Trace

`pestPressureComponents` derives a deterministic daily pressure from seed/field/crop, days planted and weather, and clamps it through `advancePestPressure`. For this insect, `diseaseInfectionPressure` is not applicable (it throws for non-disease profiles, `pests.ts:877-879`); the live path is the accumulator. Soybean's aphid pressure is then narrowed to the insect guild, stage-gated, and multiplied by `stand.gddAccrued / 420` at settlement. The model is seeded and bounded but restarts from constants each tick (one-day accumulator, WLD-SBA-L4).

## Verdict

Pressure model: **fully functional** for seeding and bounds; not a multi-day epidemic.
