# Stage 2 - Baseline view

**Question:** capture the before observation; confirm notice/work-order counts,
cash, debt and NAV are present.

## Contract (what the docs promise)

- `lat.md/tools.md#Observations`: `buildObservation` projects "work orders,
  alerts, deadlines, notices, postings, and the previous-day result into one
  `Observation` ... The provider loop rebuilds this view per round and trims it
  to the discovered context window."
- `lat.md/runner-internals.md#Observation and result caching`: one view is cached
  per state/options pair; the observation is the agent's baseline for `mode:'delta'`.
- `lat.md/finance.md#Night settlement`: Night is where cash, debt and NAV settle,
  so the baseline must carry the settled finance fields if a delta is to mean
  anything.

## Implementation

`src/farmbench/engine/observe.ts#buildObservation` returns (lines 4331-4402 and
4678-4712):

- `tick`, `yearIndex`, `day`, `phase`, `date` - clock identity (4332-4336);
- `workOrderCount: workOrders.length` (4381) over the non-terminal list built by
  `src/farmbench/engine/observe-views.ts` (4820-4821, terminal statuses at 35-39);
- `noticeCount` and `notices` from the merged notice list (4382-4385), with
  `noticeCount: allNotices.length`, the 100-cap slice, and `noticesDropped`
  (observe-views.ts 5184-5234, 6030-6038);
- `finance: { cashCents, debtCents, operatingLineCents, navCents }` (4391-4402),
  where `navCents` is `options.navCents ?? terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')`;
- `activity: { postings, events }` for the current day (4707-4711), plus the
  injected transcript at the dispatcher.

The dispatcher adds `rounds`/`phaseLocks` through
`src/farmbench/tools/tool-codes.ts#withObservationRounds` (111-132) after the
handler returns (`src/farmbench/runner/dispatcher.ts` 1644-1650).

## What works

- All five headline values are present on the live path: notice count,
  work-order count, cash, debt, operating line and NAV.
- `navCents` is always populated by `buildObservation` even when the caller
  supplies none, and follows the terminal-basis rule (holding unless bankrupt).
- The baseline is a pure read: `get_observation` returns `state` unchanged, so
  capturing it cannot disturb a fixed-seed run.
- The notice count and the notice list come from the same merged list
  (`mergeNoticesById` over persisted notices plus cold-exposure comparators), so
  `noticeCount = notices.length + noticesDropped` holds in the full-observability
  case (test-pinned by `tests/unit/engine/wave4-observation-fixes.test.ts`
  206-225).

## What is broken or missing

1. **`workOrderCount` is not the farm's work-order count.** It counts only
   non-terminal orders (`complete`/`cancelled`/`failed` are filtered at
   observe-views.ts 4820-4821). That is a defensible "open work" count, but the
   field name and `ObservationDelta.workOrderCountDelta` do not say "open", and a
   delta consumer cannot tell that a completed order left the list.
2. **`navCents` has no basis label.** `Observation.finance.navCents` is typed
   optional with the comment "Operator-visible per-run NAV snapshot for telemetry
   dashboards" (observe.ts 2810-2815). The value switches from holding to forced
   when the farm becomes bankrupt (4398-4400), so a baseline captured before and
   an after captured after bankruptcy compare two different valuation bases with
   no field saying so.
3. **`noticesDropped` is omitted at zero** (observe.ts 4384), so a consumer must
   treat absence as zero. The delta later treats absence differently (see stage 5).
4. **The baseline is recorded before the result is bounded.** In
   `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` the projection runs at
   1048-1053 and `boundToolResultData` at 1054; the `LAST_PROJECTED_OBSERVATION`
   baseline is the unbounded observation even when the model only receives a
   512 KiB-capped preview (`src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES`,
   limits.ts 20; `decisionCriticalPreview`, dispatcher-transcript.ts 185-243).
   The agent can therefore be missing part of the baseline it is diffed against.
5. **`yesterday` is morning-only.** `shouldIncludeYesterday` (dispatcher.ts
   510-525) makes the previous-day result appear only in the morning and not
   after the prior day's reflection resolved. The baseline changes shape across
   phases for the same state, which the delta does not report.
6. **The baseline is updated by failed calls** (stage 1): a rejected
   `get_observation` overwrites the last good baseline with `ToolFailureData`.

## Fixes

- Rename or document `workOrderCount` as `openWorkOrderCount`, and carry terminal
  records in the delta (stage 5).
- Publish `navBasis` beside `navCents` in both `Observation.finance` and
  `financeDelta`, or make `navCents` non-optional and basis-tagged.
- Normalize `noticesDropped` to an explicit `0` or document absence-as-zero in
  the delta type.
- Record the baseline from the bounded, model-visible payload (or from a
  canonical digest of what the model actually received), not from the pre-bound
  projection.
- Do not update the baseline when the envelope is not `ok`.

## Evidence

Source-verified: `src/farmbench/engine/observe.ts`,
`src/farmbench/engine/observe-views.ts`, `src/farmbench/runner/dispatcher.ts`,
`src/farmbench/runner/dispatcher-transcript.ts`, `src/farmbench/runner/limits.ts`,
`src/farmbench/tools/tool-codes.ts`.
Test-pinned: `tests/unit/engine/wave4-observation-fixes.test.ts` (206-225),
`tests/unit/tools/leakage.test.ts` (195-241).
Runtime-probed: none.
