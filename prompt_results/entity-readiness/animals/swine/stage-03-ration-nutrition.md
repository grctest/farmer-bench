# Stage 03 — Ration and nutrition: good and bad

## Scope

Four-part swine ration, missing-soy/mineral penalty, heat intake, feed→gain
arithmetic (2.5 kg/day, 0.85 kg/day, 3.0 FCR), colostrum window, water.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action:feed (components, rationPolicy, allowIncompleteRation, transitionDays, moldRisk)`; `get_livestock_guide` lists required/substitute ration |
| Reachable | Pass | source-verified | components debited from inventory; each required line purchasable (`cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`) |
| Executed | Pass | source-verified | `evaluateRation` consumed in handler and in `herdDiscipline` |
| Effective | Pass | source-verified | missing line → `outputMultiplier` 0.45 (0.7 with substitute); `herdDiscipline` multiplies gain and yield; health/condition drift via feed sufficiency |
| Observable | Pass | source-verified | `RATION_INCOMPLETE` opt-in detail; `herdDiscipline` notice "incomplete swine ration (missing …)"; guide publishes required list |
| Settled & durable | Pass | source-verified | `feedLot.components` persisted; feed reserve/inventory/ledger posted once |
| Repeatable | Pass | source-verified | per-tick discipline |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Tool / schema | `manage_livestock action:feed` components array | `registry-livestock.ts:595-700` | source-verified |
| Registration / availability | `manage_livestock` phase `M/A/E`, `available: state.livestock.length > 0`, prerequisite `livestock` | `livestock.ts:131-140` | source-verified |
| Handler | `evaluateRation` per species/age; strict/incomplete refusal only when `rationPolicy=strict`, persisted mix, or forbidden; otherwise accepts and applies haircut | `registry-livestock.ts:640-672` | source-verified |
| Engine mutation | `feedLot.components` persisted; `rationOutputDebitPct`, `lastRationChange*` | `registry-livestock.ts:960-990` | source-verified |
| Night tick | `herdDiscipline` reads `evaluateRation(herd.speciesId, feedLot.components, herd.daysSinceBirth)` and multiplies `gainMultiplier`/`yieldMultiplier`; feeds `finalizeHerdTick` | `livestock-husbandry.ts:170-330` | source-verified |
| Growth arithmetic | `growthRatio = calibratedFeedConversionRatio(herd.speciesId)` (3.0 for `swine`); gain = feedKg / ratio capped by `cohortGrowthPotentialKg`; `peakDailyGainKg` 0.85 | `livestock-tick.ts:1531`, `livestock-growth.ts:75-95` | source-verified |
| Colostrum | `giveColostrum` within `COLOSTRUM_WINDOW_DAYS` (2); `colostrumMortalityInputs` feeds `dailyMortality` ("colostrum missed" cause) | `livestock-nutrition.ts:38,382-520`; `livestock-tick.ts:1293` | source-verified |
| Water | `waterAvailabilityForHerd` freezes/quality/trough → sufficiency; `manage_water` fill/treat | `livestock-tick-helpers.ts`, `livestock.ts:manage_water` | source-verified |
| Ledger / NAV | feed inventory debited/credited; herd value changes via weight; feed handling costs posted | `postLedgerEntry` | source-verified |

## Findings

- **SW-02 (High)** — the live FCR is always the finisher baseline (3.0),
  because `calibratedFeedConversionRatio('swine')` resolves `swine_finish`;
  the `swine_sow` FCR 6 and `swine_nursery` FCR 1.8 baselines are unwired.
- **SW-11 (Low)** — the 120-day curve reaches 7 kg at ~1.45 days; the 7 kg
  weaning waypoint is not respected by `weightAtAgeKg('swine', …)`.

## Verdict

**Fully functional** for the four-part ration and omitted-component penalty
(the "forgot soy" trap is real and consequential). Growth-curve weaning
semantics and role-scoped FCR need fixes (SW-02, SW-11).

