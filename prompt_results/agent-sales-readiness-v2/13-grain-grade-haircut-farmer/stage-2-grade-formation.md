# Stage 2 - Grade formation

Trace how grade is written onto a harvested or stored lot and whether the agent
can read it back.

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Harvest grade | crop-quality assigns the lot grade | `src/farmbench/engine/crop-quality.ts` (harvest/completion seam) |
| Storage aging | grade worsens by stored days, 1.5x for storage-sensitive crops | `src/farmbench/engine/crop-quality.ts:2780-2790` |
| Drying regrade | `high moisture` -> US No. 1/2/3 by final moisture | `src/farmbench/engine/crop-quality.ts:2760-2778`, applied at `src/farmbench/engine/drying.ts:856-866` |
| Heat damage | overheated bean lots stamp `heat_damaged` | `src/farmbench/engine/drying.ts:868-950` |
| Sale-grade gate | shared by every grain outlet; caps at `sample` for refusal/bruise/chilling/mycotoxin | `src/farmbench/engine/drying.ts:1378-1440` |
| Read-back | observation sales slice carries the lot grade | `src/farmbench/engine/observe-views.ts:874-883` |
| Worst-grade rule | multiple quality sources settle on the lowest grade | `src/farmbench/engine/grade-discounts.ts:91-...` |

## Trace

Grade is written by the harvest/quality pipeline, aged in storage, changed by drying (up or down), and capped at sale by `effectiveGradeForLot`. The read-back path shows the lot's persisted grade, and the settlement helper re-derives overrides from lot-carried fields (DON, germination, bruise, moisture, splits, foreign material) before pricing, so a stale label cannot hide a defect.

## What works

- Grade flows from harvest to storage to sale with persisted state.
- The sale gate is shared by spot, elevator, direct and Night limit fills.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
