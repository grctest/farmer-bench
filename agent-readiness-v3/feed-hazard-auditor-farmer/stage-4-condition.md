# Stage 4 — Condition

## Intended behavior

`lat.md/nutrient-herd-detail#Body condition and hazards` cites `bodyConditionScore` / `bcsTrend` and `lat.md/nutrient-herd-detail#Reserves and mortality` cites `conditionDrift` and `dailyMortality`: hazard exposure should erode body condition over successive nights and raise mortality, so a never-poisoned herd keeps higher condition and survival. `lat.md/livestock-systems#Nutrition and growth` likewise ties reserves and quality to condition.

## What works now

- The pure helpers are real and deterministic. `conditionDrift` (`src/farmbench/engine/livestock-reserves.ts:124-170`) reduces condition on feed/water shortfall, thermal load, disease and low health, and returns a `healthDelta`; `dailyMortality` (`:176-237`) adds rate terms for feed, water, condition, health, thermal, crowding, disease and age. `bodyConditionScore`/`bcsTrend` live at `src/farmbench/engine/livestock-depth.ts:9-68`.
- `track_condition` seeds and reads the bounded 14-entry history (`src/farmbench/tools/registry/animal-care.ts:527-576`); probe: `history:[4.42]`, `trend:{direction:'steady', entries:1}`. After a 365-day season the history was full (14 entries) and the condition value had moved.
- In `updateLivestock`, `conditionDrift` is applied each tick and its `healthDelta` folded into health (`src/farmbench/engine/livestock.ts:250-261`), and shortfalls do raise mortality (`:226-237`).
- Condition-based mortality is in the live tick's rate (`conditionMortality`, `src/farmbench/engine/livestock-tick.ts:699-700,774`).

## What is broken or missing now

- **FH-5 (High): hazard-driven condition/mortality does not settle.** In the seed-1 pair of 365-day seasons, the hazard run (364 moldy feeds) ended at `conditionScore 4.92, head 12` versus the screening run at `conditionScore 5, head 12`. Health 0 did not increase losses:
  - The live tick recomputes `conditionScore` from **weight** each phase for growth species via `bodyConditionScore` (`src/farmbench/engine/livestock-tick.ts:692-698`), so a health-driven condition debit from `conditionDrift` is re-derived from weight on the next phase rather than compounding.
  - The live `mortalityRate` has **no healthPct term** (`src/farmbench/engine/livestock-tick.ts:770-783`); the `health < 0.6` branch of `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:204-207`) is only in the superseded `mortalityCheck` stub (`src/farmbench/engine/livestock-tick.ts:3`).
  - Even if a health term were added, `dailyMortality` floors sub-threshold losses (`headLost = floor(head * bounded)` when `bounded < 0.5`, `src/farmbench/engine/livestock-reserves.ts:228-235`), so a chronic ~0.006/day rate on a 12-head herd yields 0 integer deaths every single day and never accumulates. `updateLivestock` uses the same floor for `starved === false` (`src/farmbench/engine/livestock.ts:234-236`).
- Opening herds start with zero water reserve: `manage_livestock action=reserves` on a freshly bought herd reported `waterReserveL 0, feedDaysRemaining 0`, and the probe seasons lost head count early (20 bought → 12) before any hazard decision — a confound for survival comparisons (shared with the ration sibling).
- No hazard-specific condition or mortality alert is published: `obs.alerts` was empty and `HerdObservation` carries no trend/hazard field (`src/farmbench/engine/observe.ts:502,691-695`).

## Exact fixes

1. Add a `healthPct` term to the tick `mortalityRate` in `src/farmbench/engine/livestock-tick.ts:770-783` and make `updateLivestock` / `dailyMortality` carry fractional expected deaths in a bounded accumulator (draw integer losses from accumulated fractions via the `livestock` RNG stream) instead of flooring to zero each day (`src/farmbench/engine/livestock.ts:234-236`, `src/farmbench/engine/livestock-reserves.ts:228-235`).
2. Persist the condition debit from hazard health rather than recomputing solely from weight every phase; e.g. keep a hazard/health condition offset on the herd seam and include it in the `conditionScore` passed at `src/farmbench/engine/livestock-tick.ts:761`.
3. Seed a minimum starting feed/water reserve when a herd is bought so day-1 attrition does not mask hazard-driven mortality differences (`src/farmbench/tools/livestock/registry-livestock-sales.ts# buyLivestock`).
4. Publish `bcsTrend` and a `hazardConditionAlert` on `HerdObservation` (`src/farmbench/engine/observe.ts:691-695`).
