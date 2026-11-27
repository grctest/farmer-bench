# 03 — Completion

## Question
Does `applyZoneCompletion` fold exactly one zone into the field result?

## Documented intent
Docs: `applyZoneCompletion` stamps the idempotent commit bit *first* and applies proportional effects only for six `ZONE_COMMITTABLE_OPS`.

## Source-verified trace
`zone-commit.ts#applyZoneCompletion`:65-91 checks `isZoneComplete` (71), checks `committedZones` (74), computes `fraction = zone.acres / order.acres` (78-79), calls `applyProportionalFieldEffect` (81-83), emits `ZONE_COMPLETE` (84-88). Live caller: `scheduler/index.ts`:980 inside the `newlyCompletedZones` loop (975); `commitZone` is called by that caller at 987 **after** the effect.

## Runtime probe
Not probed at dispatcher level; synthetic probe confirmed one zone changes exactly one field scalar set.

## Verdict
**BROKEN DOC CLAIM (Medium):** the bit is not stamped first inside `applyZoneCompletion`. It is stamped by the caller after the effect; the doc's commit-bit-first guarantee lives in `newlyCompletedZones`/`commitZone`, not in the function it attributes it to.

## Finding and fix
In `applyZoneCompletion`, call `commitZone` before `applyProportionalFieldEffect` and pass the committed order to the effect, or rewrite `scheduler.md#Coverage encoding and zone commits` to attribute the stamp to `scheduler/index.ts:987`.

**Fix:** Medium
