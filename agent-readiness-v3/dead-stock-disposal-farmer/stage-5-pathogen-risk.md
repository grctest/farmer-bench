# Stage 5 — Pathogen risk

## Intended behavior

Neglect and disposal choices must change outbreak risk through a single, live disease-introduction multiplier. `lat.md/livestock-systems.md#Predation and barn hygiene` states that `src/farmbench/engine/predation.ts#chooseDisposalMethod` and `#predationIntroductionMultiplier` "feed a single multiplier into the existing disease-introduction path in `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`." `lat.md/livestock-systems.md#Welfare and husbandry` adds that week-old dead stock seeds a filth-route outbreak via `#DISPOSAL_COMPOUND_PATHOGEN`. Section 4 names `advanceHerdDisease`'s introduction path explicitly.

## What works now

The main introduction path is genuinely wired: `src/farmbench/engine/livestock-tick.ts:483-496` calls `advanceHerdDisease` every Night with `introductionMultiplier: predationIntroductionMultiplier(herd)` (`:493`), and `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease:60-74` applies `Math.max(1, input.introductionMultiplier ?? 1)` to annual risk before converting it to a daily draw. A new infection posts a `HERD_INFECTION` notice and quarantines the herd (`livestock-tick.ts:497-505`). The compounding outbreak path also works under `realism_v1`: the seed-1 probe showed `disease: 'enteric'` appear on the neglected herd by day 16, matching `DISPOSAL_COMPOUND_PATHOGEN = 'enteric'` (`src/farmbench/engine/livestock-husbandry.ts:979`) and the `disposal.avian` draw (`:1103-1127`).

## What is broken or missing now

**The neglect→outbreak edge is off in the default ruleset.** The pathogen/charge outbreak seed lives inside `advanceDisposalCompounding`, which is `realism_v1`-gated (stage 4, `src/farmbench/engine/livestock-husbandry.ts:1058`). The seed-1 `standard` probe kept 8 undisposed deaths pending for 25 days and the herd's `disease` field stayed `null`. A player using the default public run can neglect every carcass all season with zero disposal-driven pathogen risk.

**The live multiplier is nearly inert and points the wrong way for method choice.** `predationIntroductionMultiplier` (`src/farmbench/engine/predation.ts:476-487`) is `1 + (90 - bedding)/300 + pests×0.01 + (method === 'bury' ? 0.1 : 0)`. With `advanceHerdDisease`'s base annual risk of `0.02 × housingRisk × (0.5 + density) × (1 - vaccinationCoverage)` (`src/farmbench/engine/livestock-disease.ts:60-65`), even a filthy herd with pests barely moves the daily draw. Worse, `bury` is the *only* method that adds to the multiplier (0.1), so the low-pathogen burial choice advertised in stage 3 is the one that raises disease-introduction risk.

**Compounding outbreak is a one-shot infection, not compounding spread.** `advanceDisposalCompounding` only seeds disease when `current.disease === undefined` (`src/farmbench/engine/livestock-husbandry.ts:1102`), with fixed severity 0.4 and 14 days remaining (`:1118-1122`). The nightly `outbreakProbability` grows with days late, but once infected, additional neglect does not worsen or re-roll it — the pathogen edge stops after the first hit.

**No agent-visible risk readout.** Neither `get_observation` nor `manage_predation status` publishes the current `predationIntroductionMultiplier` or a disposal-pathogen probability; `status` returns raw bedding/pest counters (`src/farmbench/tools/registry/predation.ts:105-118`). The agent cannot compare the pathogen cost of `render` vs `compost` vs `bury`.

## Exact fixes

1. Promote the disposal outbreak seed to `standard` or gate the persona contract on `realism_v1` (DS-01 fix 1); until then the stage-5 edge is only testable under the opt-in ruleset.
2. Correct the multiplier sign at `src/farmbench/engine/predation.ts:481`: burial should *reduce* introduction (e.g. multiply by 0.9) and compost/render should be neutral or modestly protective, matching the "legal disposal beats pathogen risk" premise.
3. Expose `introductionMultiplier` and the derived daily outbreak probability in `manage_predation action=status` and in a `buildObservation` alert so method choice is an informed risk trade.
4. Let repeated stale nights escalate an existing disposal-seeded infection (or re-roll after `daysRemaining` expires) inside `advanceDisposalCompounding` rather than skipping whenever `disease !== undefined` (`src/farmbench/engine/livestock-husbandry.ts:1102`), so compounding risk truly compounds.
