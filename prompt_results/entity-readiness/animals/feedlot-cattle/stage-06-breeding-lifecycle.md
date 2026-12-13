# Stage 6 - Breeding and lifecycle timing, including too early and too late

**Entity:** `feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head placed at 380 kg / 180 days old, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** The 380->650 kg growth and phase gain penalty are real, but the age-based phase bands make the documented starter/grower/finisher sequence unreachable in one finishing period (FF-F02), and the same 180-day number is used as both finishing duration and age (FF-F04).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PARTIAL | No breeding for feedlot (correct: `FEEDLOT_NOT_BREEDABLE`, excluded from `breedable`); growth/phase through feed and status. |
| Reachable | PARTIAL | Placement at 380 kg / 180 d; the phase sequence is declared by feed, but the expected phase is age-derived. |
| Executed | PASS | `cattlePhaseGainFactor` applied in `herdDiscipline` at Night; gain through `cohortGrowthPotentialKg`. |
| Effective | PARTIAL | A 180-day finish from age 180 ends at age 360, always `grower`; declaring `finisher` costs 0.8 gain for the whole period. |
| Observable | PASS | Phase readout, notices, cull class with weight/health reason. |
| Settled / durable | PASS | Weight, phase, feedLot persist. |
| Repeatable | PARTIAL | A second pen is fine, but the phase trap repeats every period. |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Placement | `buy_livestock` | feedlot | `buyLivestock` | `avgWeightKg = 380`, `daysSinceBirth = 180` | n/a | herd | result | cost | `registry-livestock-sales.ts#buyLivestock` | source-verified |
| Phase expected | Night | every feedlot | `cattlePhaseForAgeDays(daysSinceBirth)` | starter <= 90, grower <= 365, finisher > 365 | `herdDiscipline` | n/a | notice | none | `livestock-ration.ts#cattlePhaseForAgeDays` | source-verified |
| Phase penalty | Night | herd discipline | `cattlePhaseGainFactor(declared, expected)` | 1 / 0.8 / 0.6 | `advanceHerdForTick` | `feedLot.phase` | "cattle phase missed" | none | `livestock-ration.ts#cattlePhaseGainFactor` | source-verified |
| Growth | Night | every herd | `cohortGrowthPotentialKg` | gain capped by 1.5 kg/d ceiling and 650 target | same | `avgWeightKg` | cohort status | none | `livestock-health.ts#cohortGrowthPotentialKg` | source-verified |
| Readiness | sale/quote | feedlot | `cullClassForHerd` | ready at >= 70% and <= 140% of 650 kg and not sick | n/a | weight/health | reason | n/a | `livestock-cohorts.ts#cullClassForHerd` | source-verified |
| Curve | readouts | feedlot | `weightAtAgeKg('feedlot', age)` | **650 kg at age 180** | n/a | n/a | growth curve tool | n/a | `livestock-growth.ts#weightAtAgeKg` | source-verified |

## Findings in this stage

- **FF-F02 (High)** - purchase age is `max(180, ageAt380kg)` = 180 days; a 180-day finish ends at day 360, so `cattlePhaseForAgeDays` always returns `grower`; a fed `finisher` phase is penalized 0.8 for the entire finish. The documented "starter/grower/finisher over 180 days" is not what the engine assigns. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#ff-f02).
- **FF-F04 (Medium)** - `SPECIES_GROWTH_CURVES.feedlot.daysToMarket = 180`, so `weightAtAgeKg('feedlot', 180) = 650 kg`, while a 180-day-old purchased feeder actually weighs 380 kg. The curve uses the finishing duration as the age clock. Any unweighed initialization or readout at age 180 is 270 kg heavy. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#ff-f04).

## Positive evidence

- The phase gain penalty is consumed on the live Night path (the prompt's "resolved" claim is confirmed) and is not a dormant constant.
- Feedlot is correctly excluded from breeding: `breed` returns `FEEDLOT_NOT_BREEDABLE`, sync/embryo transfer reject it, and a legacy bred feedlot is normalized without adding calves.
- Growth is capped at the 650 kg market target, so a pen cannot silently exceed market weight through gain.
- The cull class publishes weight share and days on feed with a specific reason, and processing refuses `not_ready` for graded-carcass.

## Negative evidence / gaps

- **Source arithmetic:** starting at 380 kg, the best-case curve ceiling near 380 kg is about 1.46 kg/day, so 180 days can add at most ~262 kg (about 642 kg), just short of the 650 target; the documented 1.5 kg/day x 180 = 270 kg assumes the peak rate holds. This is a small optimism in the target, not a blocker.
- The phase bands (FF-F02) and the age/weight conflation (FF-F04).
