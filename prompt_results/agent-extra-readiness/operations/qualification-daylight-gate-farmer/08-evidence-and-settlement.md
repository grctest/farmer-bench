# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show only qualified, non-fatigued, daylight operators in settled work?

## Intended contract (docs)

`lat.md/runner-scripts.md#Scripted farm driver` (line 11) publishes the fixed-seed 365-day reference. `lat.md/scoring.md#NAV and outcomes` (line 9) defines terminal outcomes. `lat.md/simulation.md#Phase clock` (line 9) fixes four phases/day and a 365-day year. `lat.md/scheduler.md#Scheduling loop` (line 33) says only qualified operators bind.

## What works

- **A fixed-seed year completes through the public dispatcher.** Probe `out-06`: `advance_one_day` ×365 on seed 1 reached `yearIndex: 1, day: 1, ticks: 1460` with `endFail: null`, one till order `complete`, terminal hash `579ce584…`. The CLI no-op year similarly reports 1460 steps, `finalHash: 8a648f99…`, `navCents: 19359296` (`probes/out-cli-year.txt`).
- **Settlement is real.** The bound till order reached `status: 'complete'` and its operator binding was released (`operatorId: null`) — the scheduler posts costs and applies completion effects through `createSchedulerSystem` (`scheduler/index.ts:1148-1271`).
- **Daylight has no illegal-night effect over the year.** Probe `out-06` `daylightAtEnd: 10.99` and `gatingNotices: []`; the year produced no `OPERATOR_EXHAUSTED`/`WORK_ORDER_PAUSED`/`CROP_SETTLEMENT_FAILED` notices because the single owner order was qualified, rested and ran inside daylight.

## What is broken or missing for an AI agent

- **The evidence is vacuous on the gating question.** Probe `out-06` settles exactly one order bound to `W-owner`. The owner is qualified for everything in the helper (probe `out-05`: spray/haul/till all `true`) and never builds fatigue in this run, so a clean year does **not** demonstrate that an unqualified or over-fatigued operator was excluded — the persona would need a hired hand doing sustained work, which bankrupts the seed-1 farm at day 157 (`endFail: 'BANKRUPT'` in the earlier hired-worker probe) before enough evidence accrues. Profitability is out of scope, but the gating evidence ceiling is real.
- **Settled work does not record which gate decisions were made.** The settlement output has `status` and `operatorId` only; there is no persisted `qualifiedAtBinding`, `fatigueAtBinding` or `daylightHoursAtBinding`, so a 365-day archive cannot retroactively prove "only qualified, non-fatigued, daylight operators settled work".
- **No agent-facing year report of gate events.** `end_fail`/notices exist, but there is no `get_gating_audit` tool aggregating qualification/fatigue/daylight refusals across the season.

## Fix

1. Persist per-order binding evidence (`qualifiedAtBinding`, `fatigueAtBinding`, `fieldHoursAtBinding`, gate code) on the work-order record or a bounded audit seam, and surface it via `get_work_orders`.
2. Add a read-only `get_gating_audit` tool aggregating counts of `OPERATOR_EXHAUSTED`, `NOT_CERTIFIED`, `INSUFFICIENT_SKILL`, `REGULATORY_BLOCK` and night/zero-daylight pauses over the run.
3. Add a fixed-seed regression that runs a season with a deliberately over-fatigued/at-low-skill hired operator (capitalised so bankruptcy does not mask the result) and asserts no such operator settles any order once F1–F3 are fixed.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1148-1271`; `src/farmbench/runner/scripted.ts#runScriptedFarmYear`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `--seed 1` probes `probes/out-06-year.json` (`year`, `wiring`) and `probes/out-cli-year.txt`.
