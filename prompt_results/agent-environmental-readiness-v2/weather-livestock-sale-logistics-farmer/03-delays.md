# Stage 3 - Delays

## What works (source-verified)

- A missed pickup is rescheduled to `dueOrdinal + 3`, keeping the product and
  the reduced amount (`src/farmbench/engine/livestock.ts`, ~lines 727-744). The
  year boundary converts correctly through absolute ordinals
  (`dueYearIndex`/`dueDay` recomputed from the ordinal).
- `settleDueProcessing` (`src/farmbench/engine/market-system.ts`, ~lines
  1124-1173) collects the (reduced) receivable when due; it runs after the
  livestock system in the same Night tick
  (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, livestock before
  markets), so a miss that moves the item does not get collected the same
  Night.
- `lat.md/tool-plumbing.md` documents the shared due date between
  `processorPickupFromSale`, `settleDueProcessing` and the pickup outcome.

## Gaps for an agent

- **No pre-emptive reschedule or cancel**: the only way to move a pickup is to
  miss it; there is no post-booking mutation (SL-02, Medium).
- The +3-day reschedule is not bounded by remaining severe weather and does not
  re-check processor slot capacity (SL-14, SL-10) (Low / Medium).
- The reduced amount is never written off against the receivable, so the delay
  is a cash-timing event, not a NAV loss (SL-01, High).

## Fix

Add a `reschedule_pickup`/`cancel_pickup` action keyed by scheduled item id
(with a standing or fee consequence and a capacity re-check), and post the
missed-pickup loss against `receivables` in the miss branch.
