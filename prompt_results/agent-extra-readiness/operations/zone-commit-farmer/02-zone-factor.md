# 02 — Zone factor

## Question
Does `zoneFactor` reflect the real per-zone effect on the multiplier?

## Documented intent
`lat.md/scheduler.md#Coverage encoding and zone commits`: `zoneFactor(legacyFactor, fraction) = factor^(zoneAcres/orderAcres)`.

## Source-verified trace
`src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor` (43-46) returns `legacyFactor ** fraction` with a `<=0` guard. Its live callers are all inside `applyProportionalFieldEffect` (lines 112, 113, 115, 127, 136, 145) for till/mulch/roll/weed, reached from `applyZoneCompletion` (81-83). `src/farmbench/engine/crop-zones.ts:461` uses an unrelated local variable of the same name; it is not this helper.

## Verdict
**WORKS (source-verified).** The helper feeds real field scalars (residue, weed seedbank, phosphorus stratification) and the exponent composes multiplicatively over zones. `stone_pick`/`bale_straw` deliberately act only on the final zone because their effects are integral (`zone-commit.ts:149-167`), so no partial over-pick.

## Fix
None. Optionally expose the composed value (see `01-orientation.md`).

**Evidence:** source-verified (`zone-commit.ts#zoneFactor`, `zone-commit.ts#applyProportionalFieldEffect` with live caller `applyZoneCompletion`). No dispatcher probe was run for this stage.
