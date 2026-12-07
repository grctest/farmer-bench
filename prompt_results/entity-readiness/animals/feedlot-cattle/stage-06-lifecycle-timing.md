# Stage 6 - Breeding and lifecycle timing (too early, too late)

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Phase bands | `src/farmbench/engine/livestock-ration.ts#cattlePhaseForAgeDays`: starter <= 90 d, grower <= 365 d, finisher > 365 d | source-verified |
| Phase gain penalty | `#cattlePhaseGainFactor(expected, fed)`; consumed on the husbandry/registry path (prompt note: resolved) | source-verified |
| Purchase age | `buyLivestock`: `max(WEAN_MIN_AGE_DAYS.feedlot = 180, ageFromWeightDays('feedlot', 380))`; 380 kg on the published curve is ~43 days, so placement age is 180 | source-verified |
| Growth | `SPECIES_GROWTH_CURVES.feedlot`: 40/250/650/750 kg, 180 d, FCR 6, lifespan 540; `weightAtAgeKg` reaches 650 exactly at day 180 for a birth-to-market animal | source-verified |
| Placement weight | `FEEDLOT_PURCHASE_WEIGHT_KG = 380` (`src/farmbench/engine/livestock-growth.ts`) | source-verified |
| Finish arithmetic | 180 d placement + 180 d finish = age 360 at sale | source-verified arithmetic |

## Findings

### FF-F01 - Age-based phase bands make `finisher` (and `starter`) unreachable in a standard finish (Medium)

Because placement age is 180 days, a 180-day finishing period ends at age 360 - still inside the `grower` band (<=365). The agent therefore never feeds the `finisher` phase during the canonical 180-day finish, and the `starter` band is over before purchase. The documented starter/grower/finisher sequence is thus not a sequence an agent can walk for this entity; only the grower band applies, and `finisher` starts 5 days after the documented sale point.

- Fix: key phases to days-on-feed (a persisted `daysOnFeed`, already derivable as `daysSinceBirth - WEAN_MIN_AGE_DAYS.feedlot`) rather than absolute age, or shift the bands for feedlot to 90/180/365+ days on feed. Keep one authority consumed by `evaluateRation`, husbandry and `broilerPhaseForAge`-style readers.
- Positive regression: a feeder placed at day 1 sees starter, then grower, then finisher across a 180-day finish.
- Negative regression: a cow-calf animal is unaffected (phase function only used for feedlot/broiler).

### FF-F06 - Herd-level age and head abstractions (Low, shared)

Like the other species audits, `daysSinceBirth` is one herd clock and `head` mixes age classes; cull class and growth read it. No feedlot-specific invariant was found to catch a mismatch.
