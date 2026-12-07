# Findings and fixes - observation-delta-integrity farmer

Ranked Critical / High / Medium / Low. Evidence class in brackets.

## F-11-01 - Delta `changes` omits transcript, cash-flow wall and opportunities

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/observe.ts#observationDelta` (`:3592-3609`), `ObservationDelta.changes` (`:2545-2554`)
- **Why**: `changes` is built from fields, herds, workOrders, alerts, notices, deadlines, postings and events only. `activity.transcript`, `cashFlow` (the payable wall) and `opportunities` can all change within the same day, and in delta mode the agent receives neither their new value nor a change marker. A new transcript entry - including a tool error the agent should react to - is invisible until the day rolls over and a full view is returned.
- **Fix**: Add `transcript`, `cashFlow` and `opportunities` to the change set (or at minimum emit an explicit `omittedSlices` list so the agent knows the delta is partial and can request a full view).
- **Regression scenario**:
  - Positive: after a new transcript entry within the same day, the delta includes `changes.transcript.added` with the new entry.
  - Negative: with no change, those keys are absent and the delta stays header-only.

## F-11-02 - `noticeCountDelta` cannot be reconciled against `changes.notices` without the drop field

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/observe.ts#observationDelta` (`:3623-3635`); `buildObservation` (`:3255`); `MAX_OBSERVED_NOTICES` slice (`observe-views.ts:26,3538-3542`)
- **Why**: `noticeCountDelta` is the difference of the full `state.notices.length`, but `changes.notices` compares the capped 100-notice slice. Once the cap binds, one added notice can evict one old notice, giving `noticeCountDelta = +1` while `added - removedIds = 0`. The missing term is `noticesDroppedDelta`, which is published but not explained. An agent checking the obvious identity sees a phantom (+1) or a suppressed change.
- **Fix**: Document the identity in the delta (e.g. an explicit `noticeReconciliation: {countDelta, added, removed, droppedDelta}` object), or make `changes.notices` operate on the full list and let the display cap be a separate concern.
- **Regression scenario**:
  - Positive: at the cap, a new notice yields `noticeCountDelta = added - removedIds + noticesDroppedDelta`.
  - Negative: below the cap, `noticesDroppedDelta` is absent and `noticeCountDelta === added - removedIds`.

## F-11-03 - NAV delta silently suppressed when either side lacks a numeric NAV

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/observe.ts#observationDelta` (`:3586-3590`)
- **Why**: The NAV delta is emitted only when both `previous.finance.navCents` and `current.finance.navCents` are numbers. Since `buildObservation` always computes NAV (`:3271-3273`), this is dormant in normal runs, but a caller passing a partial observation loses a real NAV movement with no marker. (The prompt's suspected `navCents ?? 0` fabrication is absent - this is the opposite failure: suppression.)
- **Fix**: When one side is missing, emit `navCentsUnavailable: true` (or fall back to the current NAV as an absolute value) instead of omitting silently.
- **Regression scenario**:
  - Positive: previous NAV undefined, current 100 -> delta reports `navCentsUnavailable` or an absolute NAV.
  - Negative: both defined and equal -> no NAV field.

## F-11-04 - Delta spans phase boundaries and always echoes `noticesDropped`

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
