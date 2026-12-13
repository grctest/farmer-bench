# Stage 2 - Pause an order

Pause a work order before day 365 so its TTL starts accumulating.

## What works

- Every pause writer stamps both coordinates: `work-orders.ts:820` (`pausedYearIndex: yearIndex` beside `pausedDay`), the Night scheduler (`scheduler/index.ts:2024-2025`), and crop completion (`crop-completion.ts:1454-1455`, `crop-completion-harvest.ts:503-504`). `WorkOrderState` documents `pausedYearIndex` as "always set alongside pausedDay" (`work-orders.ts:497-499`).
- `pausedDays` (`carry-over.ts:378-397`) computes `absoluteRunDay(currentYearIndex, currentDay) - absoluteRunDay(order.pausedYearIndex, order.pausedDay)` when both current and stored year indexes are present, so a pause in year 0 day 363 resumed in year 1 day 2 ages 4 days, not a negative/reset value.
- The Night pass applies the TTL to every paused status using absolute days (`scheduler/index.ts:2280-2300`), with the explicit comment "a pause that spans the year boundary still expires".
- `isPastAutoCancelThreshold(daysPaused)` is `daysPaused >= AUTO_CANCEL_PAUSED_DAYS` (`carry-over.ts:105-107`), so a pause of exactly 21 days cancels on both the Night and resume paths.

## What is missing

- `Y-01` (Low): the legacy fallback at `carry-over.ts:386-397` - when `pausedYearIndex` is absent or the caller omits `currentYearIndex` - subtracts crop-year days (`currentDay - pausedDay`). Across a boundary that difference is negative and clamps to 0, so the TTL restarts. The comment calls this out for "legacy/restored orders"; current writers never produce it, but an old snapshot restored into a multi-year run would.

## Exact fix

Reject or migrate a paused order without `pausedYearIndex` on restore (derive it from the snapshot clock), and require `currentYearIndex` in the aging helpers instead of defaulting to the same-crop-year form.

## Verdict

Functional for current state; legacy state is a Low edge case.
