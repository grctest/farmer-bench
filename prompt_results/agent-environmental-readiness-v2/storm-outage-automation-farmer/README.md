# Prompt: The storm-outage automation farmer

Audit report for `prompts/environmental-prompts/44-storm-outage-automation-farmer.md`.
Re-derived on 2026-12-28 from the current `src/` and non-test `lat.md/` tree, plus fixed-seed (`seed 1`)
dispatcher probes over the public tool surface.

## Verdict

**Ready — the storm-outage loop is live end-to-end and every finding in this audit is implemented and verified.**

- The core loop is real and verified: `report_grid_outage` cuts grid power, `get_power_status` publishes the outage, `powerAvailable` returns false, `runNightAutomations` skips standing rules with a `power_unavailable` execution and a notice, a `generator_auto_transfer` restores backup power and burns fuel nightly through `advancePowerNight`, and recovery clears `gridUp` and resumes automation.
- Findings closed since the audit:
  1. (F-01) The power-continuity NAV bucket is forwarded by `createRun`, tracks crop-year served share via `powerContinuitySummary`, leaves a terminal mark after an unhandled outage, and is published by `get_power_status` and `get_observation`.
  2. (F-02) `report_grid_outage extend` requires an active storm event or open `power_outage` incident, annual reported days are capped (`MAX_OUTAGE_DAYS_PER_YEAR`), and event-driven causes are derived while caller simulation is flagged `simulated`.
  3. (F-03) The `power_outage` playbook mutates the power seam (`start_generator` enables auto-transfer; `check_cold_chain` protects the vaccine fridge) and refuses to charge when no generator/fuel source exists.
  4. (F-04) `createRun({ disasterCampaign })` arms without `CAMPAIGN_ALREADY_ARMED`.
  5. (F-05) Mid-outage generator installs and meter credits preserve the outage receipt counters.
- Lower-severity items (F-06 stale test expectation, F-07 pivot prerequisite documented, F-08 notice enabling tool, F-09 tool catalog, F-10 published burn policy) are also implemented.

## Stage scorecard

| # | Stage | Status | Evidence |
|---|---|---|---|
| 1 | Orientation | Working — seam fields, `assumedUp`, continuity summary | `runtime-probed` |
| 2 | Outage report | Working — bounded per call and per year, event-backed extend | `runtime-probed` |
| 3 | Fuel burn | Working — receipt counters preserved, burn policy published | `runtime-probed` |
| 4 | Automation skip | Working — notice names enabling tool | `runtime-probed` |
| 5 | Compound disaster | Working — campaign arming, real playbook effect, outage join | `runtime-probed` |
| 6 | Recovery | Working — receipt and counters complete | `runtime-probed` |
| 7 | Profit | Working — opt-in bucket forwarded, year-cumulative, published | `runtime-probed` |

## Report contents

- [verification.md](verification.md) — anchors, lat.md references, probe transcripts, test status
- [01-orientation.md](01-orientation.md)
- [02-outage-report.md](02-outage-report.md)
- [03-fuel-burn.md](03-fuel-burn.md)
- [04-automation-skip.md](04-automation-skip.md)
- [05-compound-disaster.md](05-compound-disaster.md)
- [06-recovery.md](06-recovery.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Method

- Evidence classes used: `source-verified` (read the current file/symbol and its wiring) and
  `runtime-probed` (fixed-seed dispatcher execution: `createRun({ seed: '1' })` → `createSession` →
  `invokeTool`, then `advance_one_day`); one `test-observed` failure in the existing power test suite.
- Probes were run through the public tool surface only; no live model provider was invoked.
- `prior/` and `probes/` were not created or modified (they do not exist in this folder).
