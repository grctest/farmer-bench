# Information-roi farmer — readiness audit index

Scope: one narrow systems lens — **does paid information change a real decision and a settled outcome in a fixed-seed A/B?** The audit runs two `--seed 1` dispatcher seasons (no paid information vs the full `buy_sensor`/`subscribe`/`scout_field_visit`/`run_strip_trial` bundle), buys through the real tools, applies the result to a real spray work-order decision, and diffs cash, NAV and lot choice at settlement. It does not audit sensor-noise, subscription-timeliness, staleness or forecast-skill fidelity as standalone lenses, and it excludes the farmer's home life and succession planning.

## Probe setup

All observed results were produced through `createRun({seed:'1'}) → createSession → invokeTool` with a unique `FARMBENCH_DATA_DIR`. A concurrent process was editing `src/` during the run (it briefly left `soil-grading.ts` and `agronomy.ts` syntactically invalid), so the probes were executed against a byte-stable snapshot of committed HEAD `d8f58d7`. Every source file carrying a finding was checked against that snapshot; only `registry-types.ts` had unrelated concurrent edits, and the cited `TOOL_ARG_ALIASES`/`normalizeToolArgKeys` lines were unchanged. All `file:line` citations below refer to the audited snapshot and may drift as the shared tree is edited. Probe scripts and raw JSON are kept under `probes/` and `evidence/`. No live model provider was invoked; `bun` was prefixed with `export PATH="/workspace/.tools:$PATH"`.

| Probe | Command | Observed |
|---|---|---|
| Smoke | `export PATH="/workspace/.tools:$PATH"; FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-09 bun run farmbench smoke --seed 1` | exit 0, 4 ticks, state hash `e4f7b0d0…` |
| Orientation / catalogue | `bun probes/discover.ts` | 403 tools; 29 observation keys, none info-related; 37 profit levers, none info-related; one field `F-001` (40 ac), cash 10,000,000¢ |
| Descriptive tool | `bun probes/ab-season.ts` (trace `descriptive:before`) | `get_value_of_information` ok, keys `sensors/subscriptions/scouting/trialEstimates/forecastCalibration`, cash delta 0 |
| Purchase bundle | `bun probes/ab-season.ts` (paid arm) | all four purchases ok; cash debits 18,000 + 42,000 + 2,500 + 8,200 = **70,700¢** |
| Same-day fidelity sweep | `bun probes/wide-scan.ts` | 40 paired days (1–196 step 5), **0 treatment/gate flips**; day 36 noise 1.0 vs 0.468, weeds 0.19 vs 0.20, `currentPressure` 0.403931… identical |
| Gate contrast | `bun probes/gate-contrast.ts` | day 146 paid visit → history has no `treatment`, spray `INSUFFICIENT_INVENTORY`; free scout → `treatment:false`, spray `BELOW_ACTION_THRESHOLD` |
| NAV bucket | `bun probes/nav-sensor.ts` | one rain gauge: cash −18,000¢, `sensors` NAV bucket 0 → 45,000¢, total NAV **+27,000¢** |
| Full A/B season | `bun probes/ab-season.ts` | both reach day 365 (tick 1456); control cash 4,374,542¢/NAV 21,919,544¢, paid cash 4,303,163¢/NAV 21,892,697¢; Δcash **−71,379¢**, ΔNAV **−26,847¢**; lot choice identical; trial still `running`, `seasonsObserved:0` |

## Stage documents

1. [Orientation](01-orientation.md) — what the status view does and does not show about purchasable information.
2. [Descriptive vs real](02-descriptive-vs-real.md) — `get_value_of_information` versus the four real purchase tools.
3. [Purchase exposures](03-purchase-exposures.md) — registration, routing and cash debits under `--seed 1`.
4. [Information output](04-information-output.md) — what `scoutingObservation` returns and where it lands.
5. [Trial output](05-trial-output.md) — what `stripTrialEstimate` returns and whether it reaches a decision.
6. [Decision chain](06-decision-chain.md) — seed-1 A/B of the spray decision under paid vs free information.
7. [Settlement diff](07-settlement-diff.md) — cash, NAV and lot choice at day 365.
8. [Evidence and settlement](08-evidence-and-settlement.md) — overall verdict and residual seams.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — the spray treatment decision is derived from hidden engine truth, so reducing observation noise with paid sensors/subscriptions never flips it (0 flips in 40 paired seed-1 days).
2. **Critical** — the paid `scout_field_visit` writes no `treatment` into the field state seam, so it can never gate a spray; only the free `scout_field` can.
3. **High** — `stripTrialEstimate` output is read-only: no planting/variety/input decision consumes it, and settlement occurs after the 365-day horizon.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/precision-agronomy.md#Scouting`, `lat.md/precision-agronomy.md#Strip trials`, `lat.md/information-programs.md#Sensors and subscriptions`, `lat.md/tools.md#Observations`, `lat.md/tool-plumbing.md#System tool groups`, `lat.md/scheduler.md#Work orders`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/agent-readiness.md#V3 findings remediation (current implemented state)`.
