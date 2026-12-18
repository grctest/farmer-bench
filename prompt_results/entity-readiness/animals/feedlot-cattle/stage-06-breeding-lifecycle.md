# Stage 6 - Breeding and lifecycle timing, including too early and too late

**Verdict: partial.** Feedlot is correctly non-breedable and the 380 kg -> 650 kg growth path is real, but the starter/grower/finisher bands are keyed to age since birth, so a 180-day finish placed at age 180 never leaves `grower`, and a correct receiving/starter ration is penalized.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock action:growth_curve` reads the curve; breeding actions are advertised but refuse feedlot (`src/farmbench/tools/livestock/registry-livestock.ts:92-100`). | source-verified | pass |
| Reachable | `cattlePhaseForAgeDays(ageDays)`: starter <= 90, grower <= 365, finisher > 365 (`src/farmbench/engine/livestock-ration.ts:135-142`). Purchase age is `max(WEAN_MIN_AGE_DAYS.feedlot = 180, ageFromWeightDays(380) ~ 43) = 180` (`registry-livestock-sales.ts:1961-1969`), so a placed feeder starts in `grower`. | source-verified | pass |
| Executed | `cattlePhaseGainFactor(fedPhase, expectedPhase)` returns 1/0.8/0.6 by step distance (`livestock-ration.ts:144-152`) and is consumed by `herdDiscipline` on the Night tick only when `feedLot.phase` is declared and `daysSinceBirth` is known (`src/farmbench/engine/livestock-husbandry.ts:334-354`). | source-verified | pass |
| Effective | Growth: `SPECIES_GROWTH_CURVES.feedlot` is 380 kg start basis, 650 kg market weight, 180 days, 1.5 kg/day peak, FCR 6 (`src/farmbench/engine/livestock-growth.ts:44, 62-73`); the tick caps gain at `min(feed/FCR, cohortGrowthPotential)` and caps weight at 650 (`src/farmbench/engine/livestock-tick.ts:529-563`; `src/farmbench/engine/livestock-health.ts:325-338`). `weightAtAgeKg('feedlot', 180)` returns exactly 650 (`livestock-growth.ts:179-203`). The calibrated FCR consumed at Night is 6 (`src/farmbench/engine/calibrated-livestock.ts:85-90, 160`; `livestock-tick.ts:1525-1529`). | source-verified | pass |
| Observable and recoverable | The phase is part of `feedLot` and the ration projection; the phase-missed notice names both fed and expected phases (`livestock-husbandry.ts:348-353`). | source-verified | pass |
| Settled and durable | Weight persists in `herd.avgWeightKg`; the cap is a hard write bound, so a later tick cannot inflate past 650. | source-verified | pass |
| Repeatable and economical | Too early: `cullClassForHerd` needs weight share >= 0.7 (455 kg) before the graded-carcass route is ready (`src/farmbench/engine/livestock-cohorts.ts:1550-1572`). Too late: at 650 kg gain is 0 but feed is still consumed (the pen eats at FCR >= 6 for no gain), so holding past finish burns money with no late-sale flag (FB-F8). | source-verified (arithmetic) | partial |

## Trace

- **Public tool/action:** `manage_livestock action:feed` (`phase`), `action:growth_curve`, `action:inspect`.
- **Registration/availability:** livestock group, order 81.
- **Handler:** `registry-livestock.ts#manageLivestock` feed branch (`phase` resolution at 797-802).
- **Engine mutation:** `herd.feedLot.phase`, `herd.avgWeightKg`, `herd.daysSinceBirth`.
- **Scheduler/Night caller:** `advanceHerdForTick` -> `herdDiscipline` and `finalizeHerdTick`; `advanceHerdDetail` for per-head growth on the Night tick (`src/farmbench/engine/livestock-detail-tick.ts:219`).
- **Persisted state/invariants:** `HerdState.avgWeightKg`, `daysSinceBirth`, `feedLot`; `assertHerdDepth`.
- **Observation/alert:** ration card, `cullClass` and readiness reason.
- **Ledger/NAV settlement:** weight drives livestock NAV and carcass payout; feed cost posts every tick.

## Timing problems found

1. **Age-based bands (FB-F5).** A feeder bought at age 180 is `grower`; after the full 180-day finish it is age 360, still `grower`. `finisher` (>365 days) is unreachable inside one finishing period. A correct receiving ration labelled `starter` for the first weeks is docked 0.8 despite being standard practice for newly placed cattle, while a `grower` label is "correct" by age from day one.
2. **Curve/placement inconsistency.** `buy_livestock` sets age 180 and weight 380, but `weightAtAgeKg('feedlot', 180)` is 650. Nothing reconciles the two; an unweighed herd would start from the age curve at 650 (`livestock-tick.ts:542-548`), while a bought herd starts at 380. The purchase weight is the honest one, but the age stamp makes every age-based read (phase, days on feed) use a curve age that does not match the animal's weight.
3. **Phase penalty is opt-in.** If `phase` is never declared, `cattlePhaseGainFactor(undefined, expected)` returns 1 (`livestock-ration.ts:148`), so an agent that never labels its ration avoids the discipline entirely.

## Non-breeding behavior (correct)

- `breedable`, `breedingSpeciesForHerd` and `herdBreedingSpecies` exclude feedlot; breed/sync/embryo transfer return `FEEDLOT_NOT_BREEDABLE` (`src/farmbench/engine/livestock-breeding.ts:259-...`; `src/farmbench/engine/advanced-reproduction.ts:172, 384`). `advanceHerdGestation` normalizes a legacy bred feedlot to `open` without calving (`livestock-breeding.ts`, asserted by the committed test at `tests/unit/entity-readiness/animals-feedlot-cattle.test.ts:114-123`).
- Weaning refuses feedlot (`src/farmbench/engine/livestock-growth.ts:303-313`).

## Findings

- FB-F5 (age-based phase bands, opt-in penalty, placement age/weight mismatch).
- FB-F8 (no feedlot late-sale window).
