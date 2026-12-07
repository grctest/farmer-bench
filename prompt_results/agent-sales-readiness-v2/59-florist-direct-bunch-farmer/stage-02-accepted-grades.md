# Stage 2 - Accepted grades

Does a bunch lot carry a real grade the channel accepts, and is an off-grade bunch blocked rather
than priced as top grade?

## Gate verdict

**Fully functional** for the block; **partially functional** because two grade resolvers disagree.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Grade ladder | florist_a/b/c, cull | `src/farmbench/engine/flower-contract.ts:33-38` | source-verified |
| Accepted list | florist_a/b/c, cull | `src/farmbench/catalog/data/markets/markets.json:109`, `:126` | source-verified |
| Acceptance | `channelAcceptsGrade`; cull only at a cull channel | `src/farmbench/engine/direct-channels.ts:63-73`; `market-channels.ts:615-627` | source-verified |
| Re-check of chosen lot | `if (!gradeAccepted(lot))` -> `UNACCEPTED_GRADE` | `src/farmbench/tools/registry/market-channels.ts:715-738` | source-verified |
| Direct grade resolver | raw `lot.grade ?? ''` after mycotoxin check | `market-channels.ts:126-150` | source-verified |
| Flower grade resolver | stamped -> snapshot -> `cull` floor | `src/farmbench/engine/flower-quality.ts:240-255` | source-verified |
| Cull disposal | uses `persistedFlowerSaleGrade` | `market-channels.ts:184-195`, `:655-657` | source-verified |

## What works

- A named off-grade lot is rejected after selection, so naming a lot id cannot bypass the gate.
- A cull bunch is refused by the florist channel and routed to the cull outlet/disposal.

## What is broken

- `directSaleEffectiveGrade` returns `lot.grade ?? ''` while `persistedFlowerSaleGrade` falls back
  to the storage-quality snapshot and floors to `cull`. A lot whose grade exists only in the
  snapshot is treated differently by the acceptance gate and the disposal check (F59-03).

## Fix

Use one resolver: `persistedFlowerSaleGrade` for all flower lots inside
`directSaleEffectiveGrade`.
