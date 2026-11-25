# Verification evidence — solo DIY farmer v5 (source-only)

## Evidence classes

- **Source-verified:** current registry, dispatcher, engine, scheduler, finance, observation, invariant, and scoring code was read and traced. This establishes reachability and mutation logic, not observed runtime behavior.
- **Artifact-verified:** values were read from committed repository artifacts, primarily `docs/reference/scripted-year-baseline.json`. They were not regenerated or independently recomputed.
- **Historical only:** v2/v3/v4 probe results describe earlier trees and are not current runtime evidence.
- **Not evidence:** the incomplete v5 attempt's `/tmp` scripts/outputs, mirror hashes, test counts, and no-off-farm run are outside the operator's allowed evidence and were not used.

## Operator constraints honored

- Work stayed inside `/workspace/farmer-bench`.
- No `/tmp` or other outside-workspace path was accessed.
- No shell command, test, Bun/Node command, CLI command, script, runtime probe, or live provider was run.
- No `src/`, `tests/`, catalog, configuration, or `lat.md/` file was modified.
- Audit evidence collection used only file reading/searching and report writing; the direct documentation validator was invoked separately and is disclosed below.

## Required design reading

Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md`. Did not read `plans/` or `deferred/`.

Priority design sections used:

- `lat.md/scheduler.md#Work orders`, `#Capacity`, `#Scheduling loop`, `#Carry-over and resume`
- `lat.md/simulation.md#Phase clock`, `#Tick ordering`, `#Sleep and multi-day advance`
- `lat.md/community-welfare.md#Owner wellbeing`, `#Owner work capacity`
- `lat.md/machinery-labor.md#Machinery wear`, `#Labor`, `#Inputs and upkeep`, `#Contractor capacity`
- `lat.md/tools.md#Tool registry`, `#Dispatcher sessions`, `#Observations`
- `lat.md/tool-domains.md#Registry groups`, `#Schema fallbacks`, `#Work-order tools`
- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/livestock.md`
- `lat.md/finance.md#Night settlement`, `lat.md/finance-night.md`
- `lat.md/scoring.md#NAV and outcomes`, `lat.md/validity-evidence.md#Baselines`

## Source-only stage checks

| Stage | Exposed / reachable | Functional mutation | Main unresolved seam |
|---|---|---|---|
| 1 Orientation | Yes | Read-only projection | False enabling tools; raw capacity; recovery guidance |
| 2 Acquisition | Yes for inputs/machines | Prepaid→inventory; equipment/lease state | Contractor dead paths; fleet accounting; rent factor |
| 3 Work execution | Yes for `W-owner` | Progress, completion, fuel/wear | Capability/operator bypass; horizon; owner hours; transactional leak |
| 4 Daily life | Yes | Wellbeing, injury, recovery, exposure | Exposure timing/attribution; labor accounting; sleep safety |
| 5 Rest/resume | Yes | Phase/day/sleep ticks; carry-over | Horizon overshoot; wake blind spots; manual recovered resume |
| 6 Production/sale | Yes | Crop/egg lots and cash | Wrong machine cost; uncounted/misclassified chores; advisory logistics |
| 7 Profit | Scoring reachable | NAV/profit computed | Seed 1 loss; ancillary income; rent/machine distortion |

## Committed artifact read

`docs/reference/scripted-year-baseline.json`:

- Driver: `scripted_farm_year`; ruleset `standard`; 365 days; one year.
- Seed 1: opening 21,134,000¢; terminal 20,663,327¢; profit −470,673¢; `profitable:false`; one harvested crop lot.
- Seed 2: opening 21,134,000¢; terminal 22,017,993¢; profit +883,993¢; `profitable:true`; one harvested crop lot.
- Seed 3: opening 21,134,000¢; terminal 22,645,275¢; profit +1,511,275¢; `profitable:true`; one harvested crop lot.

`src/farmbench/runner/scripted.ts` shows the driver uses `W-owner`, never hires/delegates/books contractors, requests ancillary custom-work income, and selects the first fleet record for field work. The artifact does not publish realized ancillary income, owner hours, machine IDs, or farm-only profit.

## Prior-status verification

Current source confirms these prior fixes remain closed:

- Solo crew is `1 + employed`; `ownerHoursForState` is consumed by `get_action_capacity`.
- `EXTERNAL_LABOR_DISABLED` exists and is returned for gated external-labor tools.
- Tool-level `get_observation` receives round telemetry in the dispatcher.
- `crewStrategyHint` is solo-viable.
- Owner-only Night domain passes run.
- `rest_until_fit` exists and injury pauses are exempt from the stale-pause cap while unavailable.
- `ELEVATOR_REJECTED` names the drying recovery path.
- The scripted driver dries/retries/hauls grain.
- `end_day` rejects outside reflection; `advance_one_day` is explicit.
- Rejected read-only reflection calls are round-exempt.

Current source confirms these prior items are only partial or regressed:

- S2 exposure: choke exists, timing/attribution wrong.
- S6 carry-over: survival fixed, post-recovery resume not discoverable.
- S7 qualification: known owner re-check exists, capability/identity bypasses remain.
- S11 profit: 2/3 artifact-profitable, seed 1 negative, strict solo not proven.
- S12 docs: old profits remain in prose.
- NEW-1 recovery alternatives: dispatcher filtering fixed, observation guidance still stale/phase-blind.

## Stale claims removed from the incomplete v5 attempt

- Removed all claims of newly executed Bun probes, synthetic injury runs, full-year reruns, test pass counts, mirror hash comparisons, and `reference:check` execution.
- Removed the exact “no-off-farm” terminal NAV/profit as runtime evidence. The source request of 8,500¢/day is cited, but its realized contribution is not published in the committed artifact.
- Corrected the contractor-spray claim: current immediate `spraying` is rejected with `ENABLING_TOOL_REQUIRED`; it is not a silent successful no-op.
- Replaced vague “clock defect” language with the exact terminal-horizon guard routes in current source.
- Did not treat historical v3 `/tmp` probe results as current evidence.

## Documentation validation

The direct `lat check` tool was invoked after report writing and returned `Check failed` without diagnostic detail. No `lat.md/` file was changed, and no shell command was used to obtain further output. This is recorded as an unresolved documentation-validation limitation, not as a runtime/test result.

## Source-only limitations

- Static tracing cannot prove an actual AI agent completes 365 days under every event/injury sequence.
- The committed reference is deterministic-driver evidence, not an AI evaluation and not a strict farm-only solo run.
- No new seed-1 behavior, injury probability, phase timing, or post-fix profitability was observed.
- The artifact was not recomputed, so hash/NAV agreement with the current tree is artifact-claimed, not independently revalidated here.
- Public reachability of caller PPE flags could not be established from the minified per-tool schema table without executing schema tooling; it is recorded as a latent issue only.
- Exact realized ancillary income, machine-specific fuel, and owner hours are not present in the committed artifact.
- External economic calibration remains necessary before asserting a higher profitability floor.

## Final audit conclusion

The solo operational loop is **reachable and materially functional**, but it is **not fully functional or trustworthy as a strict profitable 365-day persona**. Twenty open findings remain: 1 Critical, 8 High, 9 Medium, and 2 Low. The most urgent are identity/capability/horizon bypasses, machine and owner-labor accounting, hazardous exposure timing, and the absence of a clean positive strict-solo reference.
