# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that delta integrity is live, correct, and reaching the agent, or is the delta cosmetic/unwired?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Phases advanced | 1460 (365 × 4) | `season.ts`: `phasesAdvanced:1460` |
| Final clock | year 1, day 1, morning, tick 1460 | `season.ts`: `finalClock` |
| Successful `get_observation` calls | 3 of 5 attempted (ticks 0, 365, 730) | `season.ts`, `season-attempts.ts` |
| Delta fields ever present in a tool observation | 0 (`deltaFieldHits:0`) | `season.ts` |
| Notices in state (peak) | 205 | `season.ts`: `maxNoticesInState` |
| Observed notices (peak) | 100 (capped) | `season.ts`: `maxObservedNotices` |
| Cash trajectory | 10,000,000 → 9,785,476 (tick 365) → 9,624,952 (tick 730) | `season.ts` samples |
| NAV trajectory | 21,166,000 → 20,938,992 → 20,680,968 | `season.ts` samples |
| Reconciliation of an offline same-day delta | count and currency deltas all true | `delta-reconcile.ts` |
| Cap-driven phantom removal at 150→151 notices | `removedIds:['N-0050']` still in state | `seam-defects.ts` (`A`) |
| NAV fabrication on undefined side | ±21,166,000 cents | `seam-defects.ts` (`B`) |

## What works

- The four-phase clock and season horizon are real and observable: 1460 ticks, matching `lat.md/core-primitives.md#Calendar` and the phase clock in `lat.md/simulation.md#Phase clock`.
- Night settlement genuinely moves cash and NAV across the year, consistent with `lat.md/finance.md#Night settlement` and `lat.md/finance-night.md#Transfers and compliance`; notices accumulate in state and are capped in the view exactly as `lat.md/tools.md#Observations` describes.
- When invoked offline, `observationDelta` reconciles the happy-path seed-1 pair exactly: notice/work-order count deltas match their `changes` id sets and `financeDelta` matches `buildObservation` fields. No-change and new-day behavior are correct (stage 7).

## What is broken or missing for an AI agent

- **The delta is unwired.** `deltaFieldHits:0` on every successful observation and no live caller in `src/` mean the agent plays the entire season on full views only. The mandated `noticeCountDelta`/`workOrderCountDelta`/`financeDelta` never reach a decision.
- **The cap asymmetry is live in ordinary play.** By day 92 the farm has 113 notices but only 100 are visible; any offline delta the agent computes from successive views will report `removedIds` for notices that still exist (stage 5).
- **Late-season observation gaps.** `get_observation` is rejected with `PHASE_NOT_ALLOWED` in reflection (ticks 1095/1459), so an agent cannot sample a consistent after view at those boundaries.
- **Settlement effects are visible only as full-view scalars.** There is no `cashFlow`/payable delta (stage 6), so a delta-only consumer could miss a worsening payable wall while `financeDelta` stays zero.

## Fix

1. Wire `observationDelta` into the dispatcher/tool surface (F1) and include a `kind` discriminant; verify with a seed-1 dispatcher probe that the delivered view carries the three delta fields.
2. Reconcile the notice cap with the count (F2) and add a >100-notice regression test driven through `get_observation`.
3. Allow `get_observation` in reflection and extend the delta contract to `cashFlow`/`pendingInputs`/`opportunities` (F4, F5).
4. Keep the full-view year evidence in `lat.md/tools.md#Observations` as the grounding for whatever delta contract is shipped.

## Evidence citations

`src/farmbench/engine/observe.ts#observationDelta:1383-1458`, `#buildObservation:1208-1252`; `src/farmbench/tools/registry/observe.ts#observeToolEntries:247-274`; `src/farmbench/runner/dispatcher.ts#availableToolsForSession:482-497`; `lat.md/tools.md#Observations`, `lat.md/finance.md#Night settlement`, `lat.md/finance-night.md#Transfers and compliance`, `lat.md/core-primitives.md#Calendar`; seed-1 probes `season.ts`, `season-attempts.ts`, `delta-reconcile.ts`, `seam-defects.ts`.
