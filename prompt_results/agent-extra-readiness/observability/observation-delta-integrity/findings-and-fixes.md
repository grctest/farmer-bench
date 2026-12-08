# Findings and fixes - observation-delta-integrity farmer

Ranked Critical / High / Medium / Low. Evidence class in brackets.

## F-11-01 - Delta `changes` omits transcript, cash-flow wall and opportunities

Re-verified: `changes` is built only from fields/herds/workOrders/alerts/notices/deadlines/postings/events (`src/farmbench/engine/observe.ts:3592-3609`); `ObservationDelta.changes` declares the same eight keys (`:2545-2554`); `transcript`, `cashFlow` and `opportunities` exist on `Observation` (`:1934,2040,2487-2491`) but have no delta counterpart (source-verified).

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/observe.ts#observationDelta` (`:3592-3609`), `ObservationDelta.changes` (`:2545-2554`)
- **Why**: `changes` is built from fields, herds, workOrders, alerts, notices, deadlines, postings and events only. `activity.transcript`, `cashFlow` (the payable wall) and `opportunities` can all change within the same day, and in delta mode the agent receives neither their new value nor a change marker. A new transcript entry - including a tool error the agent should react to - is invisible until the day rolls over and a full view is returned.
- **Fix**: Add `transcript`, `cashFlow` and `opportunities` to the change set (or at minimum emit an explicit `omittedSlices` list so the agent knows the delta is partial and can request a full view).
- **Regression scenario**:
  - Positive: after a new transcript entry within the same day, the delta includes `changes.transcript.added` with the new entry.
  - Negative: with no change, those keys are absent and the delta stays header-only.

## F-11-02 - `noticeCountDelta` cannot be reconciled against `changes.notices` without the drop field

Re-verified: `noticeCountDelta` uses `observation.noticeCount` (`src/farmbench/engine/observe.ts:3623-3625`) while `changes.notices` compares the capped slice (`:3597`; `engine/observe-views.ts:26,3538-3542`); `noticesDropped`/`noticesDroppedDelta` are published at `:3626-3635` (source-verified). Additional precision: the reconciliation identity also needs a cold-exposure term, because `notices: [...notices, ...coldExposureNotices]` (`:3256`) puts records in the visible list that `noticeCount` (`:3255`) does not count (same root cause as notice-cap NC-02).

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/observe.ts#observationDelta` (`:3623-3635`); `buildObservation` (`:3255`); `MAX_OBSERVED_NOTICES` slice (`observe-views.ts:26,3538-3542`)
- **Why**: `noticeCountDelta` is the difference of the full `state.notices.length`, but `changes.notices` compares the capped 100-notice slice. Once the cap binds, one added notice can evict one old notice, giving `noticeCountDelta = +1` while `added - removedIds = 0`. The missing term is `noticesDroppedDelta`, which is published but not explained. An agent checking the obvious identity sees a phantom (+1) or a suppressed change.
- **Fix**: Document the identity in the delta (e.g. an explicit `noticeReconciliation: {countDelta, added, removed, droppedDelta}` object), or make `changes.notices` operate on the full list and let the display cap be a separate concern.
- **Regression scenario**:
  - Positive: at the cap, a new notice yields `noticeCountDelta = added - removedIds + noticesDroppedDelta`.
  - Negative: below the cap, `noticesDroppedDelta` is absent and `noticeCountDelta === added - removedIds`.

## F-11-03 - NAV delta silently suppressed when either side lacks a numeric NAV

Re-verified: the NAV delta requires both sides numeric and different (`src/farmbench/engine/observe.ts:3586-3590`); `buildObservation` always populates NAV (`:3271-3273`, `options.navCents ?? terminalNavCents(...)`) (source-verified).

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/observe.ts#observationDelta` (`:3586-3590`)
- **Why**: The NAV delta is emitted only when both `previous.finance.navCents` and `current.finance.navCents` are numbers. Since `buildObservation` always computes NAV (`:3271-3273`), this is dormant in normal runs, but a caller passing a partial observation loses a real NAV movement with no marker. (The prompt's suspected `navCents ?? 0` fabrication is absent - this is the opposite failure: suppression.)
- **Fix**: When one side is missing, emit `navCentsUnavailable: true` (or fall back to the current NAV as an absolute value) instead of omitting silently.
- **Regression scenario**:
  - Positive: previous NAV undefined, current 100 -> delta reports `navCentsUnavailable` or an absolute NAV.
  - Negative: both defined and equal -> no NAV field.

## F-11-04 - Delta spans phase boundaries and always echoes `noticesDropped`

Re-verified: the full-view reset keys only on `yearIndex`/`day` (`src/farmbench/engine/observe.ts:3559-3565`), and `noticesDropped` is spread whenever defined (`:3626-3628`) (source-verified).

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/observe.ts#observationDelta` (`:3561-3564`, `:3626-3628`)
- **Why**: The full-view reset is keyed only on year/day, so a same-day delta can compare observations from different phases without saying so (`phase` is the *current* phase only). Separately, `noticesDropped` is spread unconditionally whenever defined, so an unchanged observation still yields a non-empty delta.
- **Fix**: Include `fromPhase`/`toPhase` (or reset on phase change), and emit `noticesDropped` only when it changed.
- **Regression scenario**:
  - Positive: a phase change is visible in the delta header (or forces a full view).
  - Negative: a no-change call returns only the scalar header fields.

## Verified - not a defect

- `observationDelta` **has** a live caller: `runner/dispatcher-transcript.ts:97` via `get_observation({mode:'delta'})` (`dispatcher.ts:962-968`). The prompt's "tests only" suspicion is stale.
- `financeDelta` cash/debt/operating-line equal the full-view differences exactly, and there is no `navCents ?? 0` fallback in `observe.ts`.
- Work-order count and changes both derive from the same filtered array.
- A new day returns the full current observation (`:3561-3564`).

## New findings (enhancement pass)

## NEW-01 - Delta mode reports observability-projection churn as record changes

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (`:91-97`); `src/farmbench/runner/observability.ts#observationKey` (`:87-95`), `transformFields` (`:98-117`), `withoutRecord` (`:152-160`)
- **Why**: The delta baseline (`LAST_PROJECTED_OBSERVATION`) stores the *projected* observation, so `observationDelta` compares two views that were perturbed at different ticks. The projection key includes `tick` (`observability.ts:87-95`), so under `noisy` every field/herd value is re-drawn each call and `recordChanges` (`engine/observe-alerts.ts:2462-2483`) reports all of them as `changed` even when state did not move; under `missing` the 20% drop draw also changes with the tick, so records flip between `added` and `removedIds` with no state change. The agent sees phantom churn and cannot distinguish it from real changes.
- **Fix**: Either compute the delta on the raw observation and project the delta, or make the projection draws stable per record id (exclude `tick`/`phase` from the projection key), or disable delta mode when `level !== 'full'` and return the full projected view. Add a test: same state, two ticks, noisy/missing -> empty `changes`.
- **Regression scenario**:
  - Positive: with unchanged state at two different ticks under `noisy` and `missing`, the delta has no `changes` entries (or delta mode is refused with an explicit reason under non-full levels).
  - Negative: a real state change under `full` still produces the same `added`/`changed`/`removedIds` as today, and a new day still returns the full view.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-11-01 | Confirmed (source-verified at current lines) |
| F-11-02 | Confirmed with precision note (cold-exposure term also needed; same root cause as notice-cap NC-02) |
| F-11-03 | Confirmed (source-verified at current lines) |
| F-11-04 | Confirmed (source-verified at current lines) |
| NEW-01 | New - Medium - delta churns under noisy/missing projection |

Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new. Fix collision check: NEW-01's preferred fix (stable per-record projection draws) would also change the fidelity views audited by fidelity-level-farmer F-10-01/F-10-02, so it should be coordinated with that report; the smallest non-colliding fix is to refuse delta under non-full levels. Runtime not re-probed.
