# Projections are inert

**Verdict: ADVISORY-ONLY (pass).** Survivor, herd-structure and mating helpers return planning data and never credit inventory, cash or head.

## Design intent

[[lat.md/livestock.md#Herds]]: `survivorsAfterDays` "answers a 'how many would survive N days' question for planning and calibration only — it is not the settlement authority inside `settleMortality`, so never credit it with an actual death or sale." [[lat.md/livestock.md#Detail levels]] calls `advanceReproduction` an advisory one-step projection whose live authority is `advanceHerdGestation`.

## Source trace (source-verified)

- `src/farmbench/engine/calibrated-livestock.ts:105` `survivorsAfterDays(...)`; repository-wide scan finds it only there and as a re-export at `src/farmbench/engine/livestock.ts:8` — no settlement caller.
- `src/farmbench/engine/livestock-genetics.ts:389` `projectHerdStructure(input)` builds `AgeCohort` snapshots; scan finds no caller anywhere in `src/`.
- `src/farmbench/engine/livestock-genetics.ts:297` `selectMatings(input)` is read by `src/farmbench/tools/livestock/registry-livestock-depth.ts:769-789` (`matingRecommendations`), which parses candidates from ledger records and discards caller EPDs (`:791-795`); the helper returns an array of pairs, not a state mutation.
- Live mortality authority is `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` through `advanceHerdForTick` ([[lat.md/livestock.md#Herds]]), not the projection.

## Observed state changes / rejection codes (source-derived)

- Projecting a larger surviving herd or an attractive herd structure changes only the returned data; inventory, herd head count and `cashCents` are untouched.
- `selectMatings` tool path rejects forged EPDs by ignoring them (the catalog reference animal is the authority), and cannot book a mating or a birth.
- Score effect: zero from the projections; real births/deaths move NAV only through `settleMortality` and the breeding authorities.

## Assessment

Pass. The three helpers are explicitly advisory. No finding.
