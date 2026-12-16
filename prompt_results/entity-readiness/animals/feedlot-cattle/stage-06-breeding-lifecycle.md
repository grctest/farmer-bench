# Stage 6 - Breeding and lifecycle timing

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock` phase readout | source-verified | pass |
| Reachable | `src/farmbench/engine/livestock-ration.ts#cattlePhaseForAgeDays`: starter <= 90 d, grower <= 365 d, finisher > 365 d | source-verified | pass |
| Executed | `cattlePhaseGainFactor` returns 1 for a matching phase, 0.8 one step off, 0.6 two steps off; consumed by `src/farmbench/engine/livestock-husbandry.ts` | source-verified | pass |
| Effective | Growth curve 380 kg purchase weight to 650 kg in 180 days, FCR 6 (`SPECIES_GROWTH_CURVES.feedlot`) | source-verified | pass |
| Observable | Phase readout | source-verified | pass |
| Repeatable | Age-based bands: a 180-day finish starting at age 180 stays in `grower` until day 365, so the phase label may not match the finish stage | source-verified (arithmetic) | partial |

**Verdict.** Partial: the gain penalty is live, but phase bands are age-based rather than finish-based (F-F3).
