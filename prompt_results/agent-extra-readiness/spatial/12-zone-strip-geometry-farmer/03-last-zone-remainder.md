# Stage 3 — Last-zone remainder

Question: does the final zone take the leftover rows so no cell is dropped or duplicated?

## What the source shows

`zoneStripsForField` (`src/farmbench/engine/spatial/grid-tick.ts:420-430`) assigns each zone exactly its largest-remainder allocation and advances `row += rows`. The **final zone does not absorb the remainder**: rows beyond `usableRows` are never assigned to any zone. The doc comment states this explicitly: "no zone (including the last) can absorb another zone's rows or the headland. Remainder rows for a partially zoned field stay unassigned (headland) at the tail" (`grid-tick.ts:367-375`), matching `lat.md/spatial-realism.md#Field zones` ("leaving remainder rows at the tail as headland").

No cell is dropped from the covered region and no cell is assigned twice: the strips are disjoint by construction (`row` only advances).

## Reconciliation with the prompt

The stage asks for the opposite behavior (final zone takes the remainder), which would double-count headland as cropped zone. The documented contract — and the implementation — deliberately keep the remainder as headland, consistent with stage 4. I treat the implementation as correct here and the stage wording as the thing that needs correcting.

## Verdict

**PASS** (docs-consistent): remainder stays headland, allocations sum to `usableRows`, no overlap.
