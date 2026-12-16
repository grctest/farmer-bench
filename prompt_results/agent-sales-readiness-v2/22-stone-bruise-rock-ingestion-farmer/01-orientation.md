# Stage 1 — Orientation

**Question:** does `buildObservation` expose stone load, rock-risk zones and
machine condition before fieldwork?

## What the source shows

- `src/farmbench/engine/observe-views.ts` publishes `stoneLoad` for stone-sensitive crops and a stone-pick advisory with `stoneBruiseRiskPct`, expected load after a pass and the picker tool.
- `field` records carry `stoneLoad` (bounded 0..3) and machine condition is in `get_machinery_status`/`machineryToolEntries`.
- `get_field_status` (`tools/registry/observability.ts`) exposes field condition, and soil reports include the compaction/stone quality reads.
- Work-order creation exposes the stone-pick operation and its economic threshold via `STONE_CEILING_BY_CROP`.

## Verdict

**Works.** The agent can see stone load, risk and fleet condition before harvest.
No gap.

## Evidence

Source-verified: `engine/observe-views.ts` (stone advisory),
`engine/soil-grading.ts#STONE_CEILING_BY_CROP`.
