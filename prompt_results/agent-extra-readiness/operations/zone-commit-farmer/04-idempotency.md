# 04 — Idempotency

## Question
Is a repeated completion of the same zone a no-op?

## Documented intent
Docs: re-committing a zone is a strict no-op returning the identical state reference.

## Source-verified trace
`zone-commit.ts`:74-76 returns `{state, committed:false, event:null}` when `order.committedZones.includes(zoneId)`. `work-orders.ts#commitZone`:1109-1121 is idempotent by the same bit. Caller `scheduler/index.ts`:975 filters `newlyCompletedZones` so a previously committed zone is never re-fed.

## Runtime probe
Runtime-probed (synthetic, seed-independent): second `applyZoneCompletion` on a committed zone returned `committed=false` and `state === previousState` (strict reference identity). A zone with progress <100 throws `TypeError`.

## Verdict
**WORKS** — no double-stamping observed; exactly-once holds on the exercised path.

## Finding and fix
No defect on the idempotency itself; see 03 for the misattributed stamp.

**Fix:**
