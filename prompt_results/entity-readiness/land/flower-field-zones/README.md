# Flower field zones (`flower_field_zones`) — audit index

Entity: zoned fields for repeat-cut flowers (`cut_flowers`, `sunflower_flowers`).

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. No dispatcher probe authorized; runtime is
**not re-probed**.

## Premise correction (important)

The prompt states "the current source has zoned-field machinery but no flower
crops and no per-zone cut counter/bunch lot". Current source **contradicts**
this: `cut_flowers` and `sunflower_flowers` are in `CROP_IDS`
(`schemas.ts:43-61,68`), a per-zone cut counter exists
(`cropStand.flowerCutting.cutsThisYear`, `crop-zones.ts:1199-1202`), bunch units
are used with null test weight (`crop-zones.ts:1136-1142`), the lot id carries the
cut ordinal (`crop-zones.ts:1131`), and `cut_flowers` is a work-order operation
with a `flower_cutter` specialty (`work-orders.ts:93`, `scheduler/index.ts:258`).
The prompt's premise is stale (evidence class: historical). The audit below
therefore reports what is actually present.

## Overall verdict

- **Partially functional** -> **Partially functional** (enhancement pass adds
  NEW-01, a Medium repeat-cut history-reset defect; F-01-F-04 confirmed).
- **Technical support:** flower identity, per-zone cut counter, bunch units,
  no-bushel-fallback on the lot, per-zone grade snapshot, flower-cutter crew
  binding and per-zone rollup are present. Gaps: zone flower lot ids omit the
  year (cross-season id collision), and the zone GDD tables omit the flower
  crops (silent generic fallback if a caller omits the catalog value).
- **Economic result:** not established. Source shows bunch lots and per-zone value,
  but no seed/runtime probe was run, so no per-zone flower margin is claimed.

## Documents

- [stage-01-02-identity-planting.md](stage-01-02-identity-planting.md) — stages 1–2
- [stage-03-gdd-cut-parity.md](stage-03-gdd-cut-parity.md) — stage 3
- [stage-04-05-weather-workorders.md](stage-04-05-weather-workorders.md) — stages 4–5
- [stage-06-07-units-lots.md](stage-06-07-units-lots.md) — stages 6–7
- [stage-08-09-rollup-rotation.md](stage-08-09-rollup-rotation.md) — stages 8–9
- [stage-10-11-failure-economics.md](stage-10-11-failure-economics.md) — stages 10–11
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 · High 1 · Medium 1 · Low 2 -> Critical 0 · High 1 · Medium 2 · Low 2

## Enhancement pass

Re-verification against current `src/farmbench`: confirmed 4, corrected 0,
invalidated 0, superseded 0, needs-runtime 0, new 1 (NEW-01). See
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).
