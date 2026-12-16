# Stage 8 — Evidence and settlement

Question: does the probe show sorting, preemption and both caps producing the documented behavior in real work-order state, or are the guarantees cosmetic?

## What works

- **source-verified** sorting and preemption are on the live scheduler tick
  (`scheduler/index.ts:738,1682,1740`), not test-only helpers.
- **source-verified** both cap fallbacks are recorded on the persisted order
  (`coverage.maskDetail`) and exposed to the agent through `workOrderCoverageView`/`workOrderCoverageNote`
  (`tools/registry/scheduler.ts:1149`, `observe-views.ts:2069`), and the run-cap note is emitted
  as an effect in the live tick (scheduler/index.ts:1133).

## Gaps

- The cell-cap boundary is committed-tested (`tests/unit/engine/work-orders-zones.test.ts:680-730`), but no test drives a real mask across the run cap: the run-cap note test uses an unsupported `cellM: 7` and the view test stamps `maskDetail` by hand.
- No test proves the real-field geometry path, since it has no live caller.

## Fix

- Add a bun probe under `tests/unit` (or a script) that: (a) builds a 30-acre order at `cellM: 1` and asserts `coverageGridForOrder` is null and the note says cell-cap; (b) encodes > 512 runs and asserts the run-cap note and permille bands; (c) preempts a lower-priority active order and asserts machine/operator are released and `stale` is set; (d) asserts `assertCoverageInvariants` rejects an overlapping pair.
