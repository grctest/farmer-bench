# Stage 7 - Profit

Goal: reconcile session, drench, treatment, power and follow-up costs against weight, condition, mortality, withdrawal-blocked sales and NAV; repeat weigh/drench cycles; cross a year boundary. Technical support and economic viability are reported separately.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365-day horizon. No probe run: runtime not re-probed, no seed-level profit claimed.

## Evidence matrix (technical support)

| Effect | Settlement symbol | Result | Class |
|---|---|---|---|
| Session booking | `scheduleHerdWorkDay` -> `postLedgerEntry` (`herd-work.ts:314-343`) | labor debit / cash credit; no work order | source-verified |
| Chore overtime | `recordDirectHerdChore` -> `postOnceKeyedLedgerEntry` (`herd-work.ts:155-197`) | once-keyed labor/cash above 8 chores per phase | source-verified |
| Drench treatment | `recordTreatment` (`livestock-health.ts:144-172`) | withdrawal course persisted; blocks every sale outlet | source-verified |
| Weigh value | `avgWeightKg` -> cull quote (`registry-livestock.ts:2533-2626`) and condition (`livestock-tick-helpers.ts:288`) | changes sale quote and welfare/premium reads | source-verified |
| Cold chain | `advanceHerdWorkNight` -> `vaccineEfficacy` (`vaccine-efficacy.ts:6-9`) | degrades future vaccination success, no cash leg | source-verified |
| Power cost | grid/generator paths in `src/farmbench/engine/power-system.ts` (`advancePowerNight`, `generatorBurnForNight`) | fuel/cash and outage state | source-verified |
| NAV reads | `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown` | livestock, cash, herd-condition bucket on persisted state | source-verified |
| Year boundary | `src/farmbench/core/calendar.ts#absoluteRunDay`, `src/farmbench/engine/clock.ts#advancePhase` | sessions carry `scheduledYearIndex`; due comparison is absolute | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` -> `assertHerdWorkState` | sessions <= 24, unique ids, bounded fridge/resistance | source-verified |

## Repeat cycle

The pruning of completed sessions (`herd-work.ts:250-269`) means a second and further weigh/drench cycle is bookable in the same year; the per-phase chore cap prices volume rather than blocking it. Cold-chain damage is not repeatable in the good direction: once efficacy is lost it never returns. No runtime evidence proves a second full cycle completes without a harness fault; that is **not re-probed**.

## Economic viability

Source-derived: each session costs 1,500-3,000 cents plus crew hours and, above the chore cap, `loadedWageCentsPerHour() * 2` overtime; a drench adds a withdrawal window that blocks all sales; cold-chain failure adds no cash cost but removes the vaccination return. Whether a muster schedule is profitable on seed `1` is **not established** and requires an authorized fixed-seed run. The generic reference-year artifact is not evidence for this persona.

## Verdict

Technical support: wired and reconcilable (source-verified). Economic result: **not established**.
