# Stage 4 — Growth or milk reach

## Claimed reality

A complete ration changes `dailyGainCeilingKg` or milk components through the
live species ration path, not just a notice.

## Trace

| Link | Where | Evidence class |
|---|---|---|
| Night caller | `herdDiscipline` invoked every livestock tick from `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:857`) | source-verified |
| Ration → discipline multiplier | `livestock-husbandry.ts:283-311`: `rationOutput = completeness.outputMultiplier * (1 - rationDebit)`; `gainMultiplier *= rationOutput`; for dairy `yieldMultiplier *= rationOutput`; incomplete dairy also adds `(1 - outputMultiplier) * DAIRY_TMR_HEALTH_PENALTY_MAX` (3) health per day (`:305-306`, `:1856`) | source-verified |
| Discipline → effective multipliers | `livestock-tick.ts:914-957`: `effectiveDiscipline` folds heat/parasite/thermal terms into `gainMultiplier` and `yieldMultiplier` | source-verified |
| Growth leg | `livestock-tick.ts:547-568`: `gainKg = min(feedGainKg, cohortGrowthPotentialKg(species, weight)) * discipline.gainMultiplier`; `dailyGainCeilingKg` is `livestock-growth.ts:206` and is consumed by `cohortGrowthPotentialKg` (`livestock-health.ts:334-347`) and per-head `advanceAnimalsGrowth` (`livestock-cohorts.ts:688-706`) | source-verified |
| Milk leg | `livestock-tick-helpers.ts:533-561`: `dailyMilkKg(...) * ... * yieldMultiplier * (fedTMR active ? 1.1 : 1)` | source-verified |
| Milk top-dress | stamped by `mix_tmr` and by feeding a `tmr-ration` lot (`inputs.ts:1123-1146`, `registry-livestock.ts:940-946`); consumed at `livestock-tick-helpers.ts:547-552` | source-verified |
| Milk components | `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents` (`:1098-1131`) reads `daysInMilk`, `scc`, `mastitisCases`; returns `rationBasis: 'volume-only'`; pricing at `milkSettlementMultiplier` (`:1141`) | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#computeNav` (`:1141`) via `collectRawSums` inventory sum (`:852-858`); feed expense on consumption `livestock-tick.ts:688-705` | source-verified |
| Observation | `herd.ration.outputMultiplier` / `missing` / `complete` (`observe-alerts.ts:4955-4967`); `fedTMRUntil*` is **not** projected (no reference in `observe*.ts`) | source-verified |

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Complete ration reaches gain for growth species | yes — through `cohortGrowthPotentialKg`/`dailyGainCeilingKg` × `gainMultiplier` | `livestock-tick.ts:557-567`, `livestock-health.ts:334-347`, `livestock-growth.ts:206` | source-verified |
| Complete ration reaches dairy milk volume | yes — `yieldMultiplier` on `dailyMilkKg`, plus the 1.1 top-dress | `livestock-tick-helpers.ts:533-561` | source-verified |
| Dairy growth leg (`dailyGainCeilingKg`) | not the live channel — `COHORT_DAILY_GAIN_KG` has no `dairy_cow` entry, so `cohortGrowthPotentialKg('dairy_cow', …)` is 0 | `livestock-health.ts:288-293`, `:338-347` | source-verified |
| Complete ration changes milk fat/protein | **no** — `deriveMilkComponents` has no ration input and reports `rationBasis: 'volume-only'` | `dairy-operations.ts:1098-1131` | source-verified (TMR-06) |
| Incomplete TMR reduces milk and health | yes — output multiplier (<1) applied to yield and a scaled health penalty (up to 3/day) | `livestock-husbandry.ts:290-311` | source-verified |
| Ration completeness is derived from persisted state (not caller nutrition claim) | yes — `feedLot.components` only | `livestock-husbandry.ts:283` | source-verified |
| Top-dress disclosed to agent | **no** — `fedTMRUntil*` absent from observation | `rg fedTMR src/farmbench/engine/observe*.ts` → none | source-verified |
| Value reaches NAV | yes — inventory lot value and feed reserve value are both in the inventory bucket | `scoring.ts:852-858`, `:1141` | source-verified |

## Verdict

**Partially functional.** A complete farm-mixed four-component TMR does reach
live milk volume (1.0× completeness, plus the 1.1× seven-day top-dress) and
health; the gain ceiling path is not the dairy channel. Two gaps: fat/protein
is volume-only (TMR-06) and the top-dress stamp granted by `mix_tmr` is neither
tied to feeding nor observable (TMR-05).

## Next enabling tool

`manage_livestock action=collect` (to realize milk), `get_observation`
(`herd.ration`), `mix_tmr`.

