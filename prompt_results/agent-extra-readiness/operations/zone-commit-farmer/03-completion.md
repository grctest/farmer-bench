# 03 — Completion

## Question
Does `applyZoneCompletion` fold exactly one zone into the field result?

## Documented intent
`lat.md/scheduler.md:29` says `applyZoneCompletion` "stamps the idempotent commit bit *first*" and applies proportional effects only for the six `ZONE_COMMITTABLE_OPS`.

## Source-verified trace
`src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` (65-91): checks `isZoneComplete` (71), checks `committedZones` (74-76), computes `fraction = zone.acres/order.acres` (77-79), applies the effect (81-83), builds `ZONE_COMPLETE` (84-88), and executes `void commitZone;` (89) — a no-op reference to the imported helper. Its only live caller is `src/farmbench/engine/scheduler/index.ts:980-985`, which stamps the bit with `commitZone(committed, zoneId)` at `:987` **after** the effect. `src/farmbench/engine/scheduler/work-orders.ts#newlyCompletedZones:1092-1102` filters zones already complete, and `#commitZone:1109-1121` is itself idempotent.

## Verdict
**BROKEN DOC CLAIM (Medium).** Exactly-once holds on the live path (filter + post-effect stamp), but the bit is not stamped first inside the function the doc credits, and `void commitZone` is dead code.

## Fix
In `zone-commit.ts#applyZoneCompletion`, compute `committed = commitZone(order, zoneId)` before `applyProportionalFieldEffect` and pass the committed order through; return it as `state.workOrders` update, then drop the caller's second stamp. Otherwise correct `scheduler.md:29` to attribute the stamp to `scheduler/index.ts:987`.

**Evidence:** source-verified (`zone-commit.ts#applyZoneCompletion:65-91`, live caller `scheduler/index.ts:980-987`, `work-orders.ts#commitZone`).
