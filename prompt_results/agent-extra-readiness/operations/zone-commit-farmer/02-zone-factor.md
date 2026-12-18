# Stage 2 — Zone factor

Question: does `zoneFactor` reflect the real per-zone effect on the multiplier?

## Verdict

**Works.** `zoneFactor` is the exact per-zone effect used by the live field-effect writer, and the
headland normalization ensures the product of all zone factors equals the legacy whole-field
factor. It has live callers (inside the same module), though no external/preview consumer.

## What works (source-verified)

- `src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor` (`:34–37`) returns
  `legacyFactor ** fraction` (or the factor unchanged when `legacyFactor <= 0`). This matches
  `lat.md/scheduler.md#Coverage encoding and zone commits` line 39:
  `factor^(zoneAcres/orderAcres)` composes to the legacy multiplier.
- The factor is *actually consumed* by the live effect writer, not merely published:
  - `applyProportionalFieldEffect` (`:90–212`) calls `zoneFactor` for `residueKgHa` (`:122`,
    `:162`, `:172`), `weedSeedbank` (`:124`, `:182`), `phosphorusStratification` (`:127`) and the
    lime pH step (`:145`).
  - Live caller chain to state mutation: `scheduler/index.ts:1147` →
    `applyZoneCompletion` (`zone-commit.ts:57`) → `applyProportionalFieldEffect` (`:74`) →
    `zoneFactor`. Final state carries these fields forward at `scheduler/index.ts:1512–1543`.
  - The written fields have live downstream consumers: `agronomy.ts:1513`, `:1557–1575`;
    `yield.ts:368,382`; `soil.ts:1255`; `timing-curves.ts:1189,1199`. So the factor changes
    settlement, not just a readout.
- Headland correctness (`:104–111`): `coveredFraction = min(1, coveredAcres/orderAcres)` and
  `effectiveFraction = fraction / coveredFraction`, so a zone plan that leaves unworked headland
  still composes to `factor ** 1`.
- Integral ops do not use a fractional factor: `stone_pick` and `bale_straw` act only on the final
  zone (`:186–205`), preventing a partial pass from dropping a stone class or all residue.
- Committed test (read, not executed): `tests/unit/engine/work-orders-zones.test.ts:299–301`
  asserts `zoneFactor(0.5,0.5)^2 ≈ 0.5` and `zoneFactor(0.9,0.25)^4 ≈ 0.9`; `:304–351` asserts
  per-zone till commits compose to the legacy `1000 * 0.5` residue.

## Gap

- `zoneFactor` is exported but its only callers are inside `zone-commit.ts` (grep of `src/`:
  lines 122, 124, 127, 145, 162, 172, 182). It is therefore *live* (not a dead helper) but has no
  external consumer in the observe/tool layer. The prior audit called this "no caller"; that is
  imprecise — it has internal live callers. The residual issue is that the agent cannot preview a
  factor composition (stage 1).
- Composition is asserted in tests for `till` and the generic factor; the other five
  `ZONE_COMMITTABLE_OPS` (mulch, roll, weed, stone_pick, bale_straw) are implemented with the same
  factor but not table-tested at multiplier level (committed-artifact observation only).

## Fix

- Lowest risk: leave `zoneFactor` as the shared internal helper (it is live and correct) and add
  the `previewZoneCommit` read view from stage 1 that imports it, giving the published symbol an
  external consumer and the agent a composition check.
- Extend the zone-commit test table to every `ZONE_COMMITTABLE_OPS` entry asserting the final
  field scalar equals the legacy whole-field value within float tolerance.

## Design-doc anchors

- `lat.md/scheduler.md#Coverage encoding and zone commits` (lines 35–41).
- `lat.md/engine-support.md#Zone commits and spatial health` (lines 77–83).
