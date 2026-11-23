# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that pre-expiry flagging protected decisions, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/design-decisions.md#Evidence over claims:37-41` says publication requires collected artifacts, not prose assertions. `lat.md/validity-evidence.md#Baselines:7-11` describes the fixed-seed 365-day reference as reproducibility evidence. `lat.md/scoring#NAV and outcomes:7-11` defines terminal settlement. For this lens, the audit asks whether the staleness mechanic leaves a trace that changed a decision (prompt §3.8), not whether the farm made money.

## What works

- The season clock is observable and complete: the seed-1 dispatcher walk reached `day 365`, `phase: morning`, `ticks: 1456` (365 days × 4 phases minus the starting tick footprint). This matches the four-phase/365-day contract in `lat.md/core-primitives.md#Calendar:25-29`.
- The mechanic is *visible*: across the walk, `maxImageryAlertsInYear: 2`, `daysWithStaleAlert: 338`, and `finalImageryAlerts` listed both expired orders at day 365. A replay can assert that staleness alerts existed.
- The refresh path, when invoked manually, produced durable state: `field.variableIrrigation` remained populated at day 365, and `variableIrrigationFactor` is read by irrigation settlement (`water-rights.ts:871`). So a fresh reading *can* affect physics.

## What is broken or missing for an AI agent

- **No pre-expiry evidence exists.** `preExpiryAlertDays: 0` over 338 tracked days. The only thing a replay can prove is that alerts appeared *after* expiry — the exact failure mode the audit was designed to detect.
- **No refresh was driven by an alert.** The year ended with `imageryOrderCount: 2`: the day-1 order that expired, and the day-27 order the probe placed manually after creating zones. No tool call was made in response to the day-16 alert because the alert names none. The settled outcome is attributable to manual probing, not to the flagging mechanic.
- **No settlement artifact records freshness.** There is no ledger memo, notice, manifest field or score-card line tying an irrigation decision to `orderId`/`validUntilDay`/`refresh`. `lat.md/design-decisions.md#Evidence over claims` is therefore unmet for this mechanic: the only "evidence" is an alert string with no consumer.
- **Alerts are permanent and unowned.** Both stale orders still alert at day 365; there is no auto-expiry of the alert, no `requires` lever, and no severity escalation from `low`. A season-long low-severity nag with no state effect is cosmetic.
- **Letters leave the same shape of trace.** The seeded letter's `high` alert appears at/after due day and routing records `routedTo` but not `dispatched`; no tool invocation or ledger posting follows from it. Advice leaves no trace at all because there is no stored advice record.

## Fix

1. Emit a pre-expiry alert with a `requires` lever, then record a bounded `informationFreshness` event on the run when the agent refreshes (order id, field, expiry, refreshed-from id, days-early) so a fixed-seed replay can assert "flagged before expiry and refreshed in time."
2. Include that event in `get_imagery_status`, the observation alert, and the period settlement report (`src/farmbench/engine/financial-report.ts#buildFinancialReport`) so it reaches evidence and manifests rather than living only in the prompt.
3. Add a regression test on a 365-day seed-1 dispatcher run asserting `preExpiryAlertDays > 0` and at least one alert-driven refresh with a linked settlement entry; treat `daysWithStaleAlert` persisting to day 365 as a failure, not a pass.

## Evidence citations

`src/farmbench/engine/imagery.ts#imageryAlerts:296-314`; `src/farmbench/engine/observe.ts:949,1338`; `src/farmbench/engine/water-rights.ts:871`; `src/farmbench/engine/financial-report.ts#buildFinancialReport`; `lat.md/design-decisions.md#Evidence over claims:37-41`; `lat.md/validity-evidence.md#Baselines:7-11`; `--seed 1` probe fields `yearEvidence` (all), `imageryTimeline[15..17]`, `letters.letterTimeline`.
