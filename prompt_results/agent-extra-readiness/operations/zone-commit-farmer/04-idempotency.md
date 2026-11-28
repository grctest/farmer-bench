# 04 — Idempotency

## Question
Is a repeated completion of the same zone a no-op?

## Documented intent
`lat.md/scheduler.md:29`: re-committing a zone is a strict no-op returning the identical state reference.

## Source-verified trace
`src/farmbench/engine/scheduler/zone-commit.ts:74-76` returns `{ state, committed: false, event: null }` when `order.committedZones?.includes(zoneId)`. `src/farmbench/engine/scheduler/work-orders.ts#commitZone:1109-1121` returns the identical order reference when the bit is already set. Live caller `src/farmbench/engine/scheduler/index.ts:975` iterates `newlyCompletedZones(order, advanced)` (defined at `work-orders.ts:1092-1102`), which only yields zones not complete in the previous snapshot, so a replayed zone cannot be re-fed.

## Verdict
**WORKS (source-verified).** No double-stamping or double-application occurs on the exercised path. The guarantee rests on the caller's filter and post-effect stamp, not on `applyZoneCompletion` stamping first (see `03-completion.md`). An incomplete zone throws `TypeError` (`zone-commit.ts:71-73`).

## Fix
None; keep the caller filter. Do not remove `commitZone`'s idempotency check.

**Evidence:** source-verified (`zone-commit.ts:74-76`, `work-orders.ts#commitZone`, `scheduler/index.ts:975`). No runtime probe was run for this stage.
