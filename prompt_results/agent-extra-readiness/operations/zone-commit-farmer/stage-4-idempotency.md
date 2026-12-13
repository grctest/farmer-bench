# Stage 4 - Idempotency

Is a repeated completion of the same zone a no-op?

## What works

- `applyZoneCompletion` checks `order.committedZones?.includes(zoneId)` first and returns `{state, order, committed:false, event:null}` with the *same* state and order references (`src/farmbench/engine/scheduler/zone-commit.ts:75-77`).
- `commitZone` returns the identical order when the bit is present (`src/farmbench/engine/scheduler/work-orders.ts:1372-1384`).
- The bit lives on the persisted order (`committedZones` in `WorkOrderState`), so it survives pause/resume and phase snapshots.
- In the sole caller, `newlyCompletedZones` cannot list a zone that was already complete before the advance (`work-orders.ts:1354-1365`), so a normal replay does not re-enter the effect path.
- D/E commits are also partly self-guarded: `plant` refuses when the zone already has a non-failed stand (`src/farmbench/engine/crop-zone-commit.ts:773-785`).

## What is broken or missing

- **`FB-06-02` (Low): the caller ignores the replay contract.** `applyZoneCompletion`'s `committed` flag is never read; the caller always calls `commitZone`, increments `committedZones`, and runs `applyZoneDECommit` (`src/farmbench/engine/scheduler/index.ts:1137-1165`). If a zone ever were replayed (e.g. a future caller, a reopened order, or a state restored mid-tick), the C-owned effect would no-op via the bit but the D/E effect would run again: only `plant` has its own already-applied guard (`crop-zone-commit.ts:773-785,990-1000,1254-1475`), while fertilize/spray/irrigate/terminate/harvest rely on the caller never replaying.
- `committedZones += 1` is unconditional, so a replay would also inflate the roll-up-cache dirty notification (`notifyZoneCommits`).

## How to fix

- Honor `result.committed`: `if (!result.committed) continue;` before incrementing or running the DE commit.
- Add a `committedZones` guard inside `applyZoneDECommit` (or pass the bit) so each D/E effect is self-idempotent rather than caller-dependent.

## Evidence

- `src/farmbench/engine/scheduler/zone-commit.ts:75-77`; `src/farmbench/engine/scheduler/work-orders.ts:1354-1384`; `src/farmbench/engine/scheduler/index.ts:1137-1165`; `src/farmbench/engine/crop-zone-commit.ts:773-785,990-1000,1254-1475`.
- `lat.md/scheduler.md#Coverage encoding and zone commits`.
- Test intent (read, not run): `tests/unit/engine/work-orders-zones.test.ts:156` ("rain pause keeps done zones; zone commit is idempotent"), which drives the till path, not a D/E replay.
- Runtime: not re-probed.
