# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that every actionable slice appears, or is the mechanic cosmetic? What actually settles into the agent-visible view?

## Intended contract (docs)

`lat.md/runner-scripts.md#Scripted farm driver` says a deterministic 365-day script drives public tools and the clock advances 1460 ticks per year. `lat.md/tools.md#Observations` promises the provider loop rebuilds the view per round. `lat.md/finance.md#Night settlement` and `lat.md/finance-night.md` describe the ordered Night passes that produce the payables and postings the observation reports. `lat.md/validity-evidence.md#Baselines` says the published 365-day result is reproducibility evidence, not a profitability claim.

## What works

- The corrected probe4b drove `createRun({seed:'1'}) → createSession → invokeTool(get_observation) → invokeTool(end_phase)` through all four phases, handling reflection via `reflect`. It served **1460/1460** observations with `failedCalls:0` across **1460 distinct phase coordinates**. `readiness`, `pendingInputs`, `cashFlow`, `domains` and `opportunities` were present in **1460/1460** observations.
- Actionable records do appear and settle: notices were non-empty in 1,457/1,460 phases (capped at `MAX_OBSERVED_NOTICES=100`, `src/farmbench/engine/observe.ts:42`, hit by probe4b); deadlines were non-empty in all 1,460 (max 7); alerts appeared in 862 phases (max 3); opportunities in all 1,460 (9 distinct ids over the year). `buildObservation` derives `cashFlow` from the same settled `upcomingObligationItems` used by finance, and `activity.postings` from real ledger postings (`src/farmbench/engine/observe.ts#buildObservation:1040-1057`, `1072-1097`).
- The observation is live, not a static seed snapshot: probe1 cash/clock values differ from probe3's day-2 values, and probe4b's year spans `yearIndex 0 day 1` through `yearIndex 1 day 122`.

## What is broken or missing for an AI agent

- **The dominant herd action never becomes observable.** Probe7: the seed-1 layer herd goes from 60 head at `0:1:morning` to 0 head at the year boundary, yet `firstDue=null` and `firstHerdAlertInObservation=null` (see [stage 3](03-readiness-visibility.md)). The year produces evidence that the slice *key* exists, not that its actionable content is correct.
- **Actionable records appear without a recovery path.** Over the year, 15 notice codes, 2 deadline kinds and the `event`/`workwindow` alert families carried no enabling tool (probe4b; [stage 6](06-enabling-tools.md)). "Appears" therefore does not imply "can be acted on".
- **The observation disappears during reflection.** probe5 showed `get_observation` returning `PHASE_NOT_ALLOWED` in reflection while `get_fields` and other read tools remain callable, so the evidence stream has a documented gap precisely when the agent is asked to reflect.
- **The text prompt does not guarantee the window it advertises** (probe3 overflow at 2,500 → 9,962 chars; [stage 7](07-caching.md)), and one named enabling tool is absent from the 200-name tool line (probe8).
- Settlement metrics are visible but not profitable — the reference year remains unprofitable on all fixed seeds (`lat.md/validity-evidence.md#Baselines`); profitability is explicitly out of scope for this audit and needs external calibration, not an observation fix.

## Fix

1. Land the stage 3 fix first (synthesised `due` reasons + enabling tools for zero feed/water reserves), then re-run probe7 and assert `firstHerdAlertInObservation` is non-null and earlier than the first head loss.
2. Land the stage 6 enabling-tool fixes and assert over a seeded year that every notice code, deadline kind and alert family carries an `enablingTool`/`requires` (or an explicit `informational:true` marker for genuinely non-actionable records).
3. Add a fixed-seed regression test that drives 1460 phases and asserts the five actionable slices are present in every observation, with at least one non-empty herd-care due reason before any herd attrition.
4. Keep the no-profitability conclusion separate: do not treat the observation fixes as a profitability fix.

## Evidence citations

`src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES:42`, `#buildObservation:1040-1057`, `1072-1097`; `src/farmbench/runner/dispatcher.ts#availableToolsForSession:494`; seed-1 probe fields `observationsOk:1460`, `failedCalls:0`, `distinctPhaseCoords:1460`, `slicePresent`, `nonempty`, `max`, `firstHeadLoss`, `finalHead:0`, `noticesWithoutTool`, `deadlinesWithoutTool`; `lat.md/runner-scripts.md#Scripted farm driver`, `lat.md/validity-evidence.md#Baselines`.
