# Stage 1 — Orientation (re-audit)

Question: does the agent see the bands, their ranges and the deviation-review
rules?

## What the docs promise

`lat.md/validity.md#Calibration and performance` (validity.md:19–25) calls
per-domain calibration bands "the finer gate":
`src/farmbench/validity/calibration.ts#evaluateCalibrationBands` compares modeled
values with `#CALIBRATION_BANDS` tolerances and `#calibrationAcceptanceGate`
turns band dispositions into a publish decision. "Fail-closed deviation waivers
are scoped and expire through `#CALIBRATION_DEVIATION_REVIEWS` and
`#deviationReviewFor`."

`lat.md/validity.md#Publication gates` (line 11) adds that "an out-of-band
calibration metric passes only with `waived: true`", that V8 requires exactly one
metric per band id, and that a band held open by `#CALIBRATION_ACCEPTANCE_BLOCKERS`
fails even when its metric claims a pass. `lat.md/validity-evidence.md#Coverage
and methodology` (line 65) says band gaps are policed from the other side: a new
catalog constant without a band or a recorded exclusion fails before release.

The documented contract is four-layered: bands with ranges, observations per
band, scoped/expiring reviews as the only way to waive, and a blocker registry
that overrides waivers. Nothing in the docs states calibration is operator-only
(a fresh search of `lat.md/validity.md` for "operator-only", "agent", "tool
surface" and "deviation review" returned no matches).

## What actually exists (re-verified in current source)

- Band table: `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`
  (calibration.ts:396) with ~90 entries, spread with
  `src/farmbench/validity/calibration-bands-late.ts#LATE_CALIBRATION_BANDS`
  (calibration.ts:819).
- Review registry: `src/farmbench/validity/calibration.ts#CalibrationDeviationReview`
  (calibration.ts:1496–1512) and `#CALIBRATION_DEVIATION_REVIEWS`
  (calibration.ts:1515–1586), five entries, each carrying `bandId`, `sourceId`,
  `sourceVersion: 'packet-v1'`, inclusive `observedMin/Max`, `expiresOn:
  '2027-12-31'`, `decision`, owner, issue and rationale.
- Blocker registry: `#CALIBRATION_ACCEPTANCE_BLOCKERS` (calibration.ts:312–331),
  three entries (`market-analyst-accuracy`, `market-analyst-bias`,
  `waterlogging-onset`), validated by `#assertCalibrationBlockerRegistry`
  (calibration.ts:334–375).

## What the agent can see

Verdict: **not exposed to the agent** (unchanged from prior audit).

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` has no tool that projects
  bands, reviews, the acceptance gate or the blocker registry. A fresh grep for
  `get_calibration_status` / `calibration_status` over all `*.ts` found no
  matches; a grep over `src/farmbench/tools/registry/**` for `calibration`
  found only machinery/equipment calibration
  (`machinery-logistics.ts`, `machinery.ts`, `scheduler.ts`, `inputs.ts`) and
  sensor recalibration (`machinery-repair.ts`).
- The only calibration-named agent tool is
  `get_forecast_calibration` from
  `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`
  (info-economy.ts:1364–1366), which scores the agent's own submitted forecasts
  (MAE/RMSE/bias/Brier/coverage). `src/farmbench/engine/observe.ts#buildObservation`
  points at it as `forecast.enablingTool` (observe.ts:694) — re-confirmed this
  run. That is forecast accuracy, not publication calibration.
- `get_corn_mrtn_n_rate_band` is an agronomic nitrogen band; machine and sensor
  "calibration" use `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`.
- The only place the review list is printed is the operator script:
  `scripts/calibration-report.ts#runCalibrationReport` emits `deviationReviews`
  in its JSON output (calibration-report.ts:1433).
- `src/farmbench/public/ops-validity.ts` (lines 17–24) exposes only
  `CALIBRATION_ACCEPTANCE_BLOCKERS` plus blocker helpers from the calibration
  module; the bands and reviews are not public API. The only other new item is
  `src/farmbench/validity/baselines.ts` re-exports (baseline validation, not
  bands/reviews).
- `src/farmbench/tools/input-schema-fallbacks.json` contains arg keys for
  `get_forecast_calibration` but no `get_calibration_status` keys.

An AI agent in a 365-day season therefore learns nothing about the calibration
contract from its tool surface, and the shared word "calibration" actively
misdirects it toward forecast scoring and machine calibration.

## What is broken or missing for an AI agent

- No read of bands, ranges, observed values, waiver state or expiry (F3).
- No way to distinguish "this number is calibrated" from "this number is a
  provisional estimate" inside the loop; the provenance registers are
  operator-side only.
- Naming collision between three calibration concepts (F3).

## How to fix

Add a read-only `get_calibration_status` tool (phase `*`) projecting
`CALIBRATION_BANDS`, the latest `CalibrationBandResult`s, the matching review
(decision, range, `expiresOn`), `calibrationAcceptanceGate` and
`CALIBRATION_ACCEPTANCE_BLOCKERS`; register its argument keys in
`src/farmbench/tools/input-schema-fallbacks.ts`/`.json`. If calibration is meant
to stay operator-only, state that explicitly in `lat.md/validity.md` and rename
the agent-facing forecast tool to avoid the collision. See **F3** in
`findings-and-fixes.md`.

## Stage verdict

| Check | Result |
| --- | --- |
| Exposed (agent can discover it) | No — operator script only |
| Reachable (a live path invokes it) | Yes, for the operator: `release.ts` → `calibration-report` |
| Functional (real mutation/settlement) | Yes as a release report; no farm-state mutation |
