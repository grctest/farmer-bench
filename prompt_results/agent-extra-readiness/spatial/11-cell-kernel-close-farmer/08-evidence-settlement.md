# Stage 8 — Evidence and settlement

Question: does the closed `q_day` reach zone means, field quality and NAV in a fixed-seed year, or is the whole close cosmetic?

## What works

- **source-verified** the closed qDay reaches zone means (`qDayRollup`), field quality (`fieldQDay`), the grid quality factor, zone stand valuation (NAV) and the crop quality path - the chain is live, not cosmetic.
- **source-verified** the receipt and stats are persisted in `state.gridQuality` and the grid tool reads the checksum and zone means.
- **committed-artifact** `tests/unit/engine/grid-tick-wiring.test.ts` (named by the prompt) covers the tick wiring, and `p1-spatial-realism.test.ts` covers the kernel math.

## Gaps

- The per-cell channels are not observable by the agent (stage 1), so the correctness of the close is only visible through aggregate zone means.
- The 3-of-4 tick cadence mismatch (stage 2) under-applies annual demand by 25%.

## Fix

- Publish per-zone channel means and fix the cadence divisor or process Night cells.
