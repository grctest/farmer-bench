# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show the TTL and bump bounds in settled work-order state, or are they advisory?

## What works

- **source-verified** both bounds are applied in the Night scheduler tick on persisted `FarmState` (`scheduler/index.ts:2354-2434`), not in a reporting helper: a cancelled order is terminal and a bumped order carries `overdueBumps` in state, both visible to later passes and the run store.
- **source-verified** the invariants accept the resulting statuses (`invariants.ts:825`) and the paused-day math is absolute-day based.
- **source-verified** notices (`STALE_PAUSED_ORDER`, `OVERDUE_ORDER`) are persisted with stable ids.

## Gaps

- No committed test pins the exact day at which either cap fires (20 vs 21 vs 22) or the bump cap of 7; only the code expresses them.
- The TTL and overdue comparisons use different boundaries, so a test would have to encode the inconsistency.

## Fix

- Add boundary tests at days 20/21/22 for both caps and 6/7/8 bumps, then align the comparisons.
