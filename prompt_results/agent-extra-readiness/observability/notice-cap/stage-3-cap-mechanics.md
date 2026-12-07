# Stage 3: Cap mechanics

Confirm the feed is bounded and a burst can push a late notice out of it.

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| cap constant is 100 | Pass | `MAX_OBSERVED_NOTICES = 100` `observe-views.ts:26` | source-verified |
| pure last-100 slice | **No** | actionable-first logic `observe-views.ts:3508-3541` | source-verified |
| actionable notices kept before passive | Pass | `keptActionable` then `passiveRoom` (`3534-3540`) | source-verified |
| pond notices prioritized | Pass | `priorityIds` (`3518-3527`) | source-verified |
| burst can drop a notice | Pass | `noticesDropped = allNotices.length - notices.length` (`3542`) | source-verified |
| cap strictly bounds returned list | **No** | cold-exposure notices appended after the slice (`observe.ts:3256`) | source-verified |
| burst observed on a run | Not re-probed | runtime | runtime |

## Stage trace

- Tool/schema: `notices`, `noticesDropped` (`observe.ts:2013-2015`).
- Handler: `buildObservationTail` (`observe-views.ts:3252`).
- Engine mutation: none.
- Observation/alert: within actionable notices, pond notices are kept first, the rest are `slice(-N)`; passive notices fill leftover room.
- Ledger/NAV: n/a.

The implementation is more protective than the documented "last-100": it drops passive notices first. The residual gap is that the cap is applied before synthetic cold-exposure notices are concatenated.

**Stage verdict: partially functional.**
