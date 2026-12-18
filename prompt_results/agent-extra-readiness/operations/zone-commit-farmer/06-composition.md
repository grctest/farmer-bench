# Stage 6 — Composition

Question: does the whole-field multiplier equal the documented composition of all zone factors?

## Verdict

**Works.** Committing every zone reproduces the legacy whole-field multiplier (e.g. till residue
`× 0.5`), including the headland remainder, and the legacy path is explicitly skipped so the
composition is not doubled.

## What works (source-verified)

- Per-zone effect: `zone-commit.ts#applyProportionalFieldEffect` writes each C-owned scalar with
  `zoneFactor(legacy, effectiveFraction)` (`:114–205`), where
  `effectiveFraction = (zone.acres / order.acres) / coveredFraction` and
  `coveredFraction = min(1, coveredAcres / order.acres)` (`:104–111`).
- Composition: `∏_zones legacy^(zone.acres / coveredAcres) = legacy^(Σ zone.acres / coveredAcres)`.
  When zones sum to the covered acres, the exponent is 1 → the legacy factor. With headland,
  `coveredFraction = Σ zone.acres / order.acres`, so the exponent is still 1. This matches
  `lat.md/scheduler.md#Coverage encoding and zone commits` line 39 ("composing to the legacy
  whole-field multiplier").
- Concrete legacy endpoints: till → residue `×0.5`, weedSeedbank `×0.9`,
  phosphorusStratification `×0.7` (`zone-commit.ts:114–157`); mulch `×0.6` (`:158–167`);
  roll `×0.9` (`:168–177`); weed `×0.5` (`:178–185`); stone_pick/bale_straw act only on the final
  zone (`:186–205`).
- Integral/lifecycle one-shot guarantees: `isFinal = (committedZones?.length ?? 0) + 1 >=
  (zones?.length ?? 1)` (`:189–191, 200–202`), so a partial pass cannot drop a stone class or bale
  all residue; lime incorporation flips `lime.status` to `incorporated` only on the final zone
  (`:130–153`).
- No double-apply with the legacy completion: `scheduler/index.ts:2588–2594` skips
  `applyFieldOperationCompletion` for completed zoned C-owned orders. D/E orders on zoned fields
  skip the whole-field settlement (`:2653–2656, :2677`) and fan out once per zone (`:2657–2670`).
- Committed test (read, not executed): `tests/unit/engine/work-orders-zones.test.ts:299–301`
  (generic composition), `:304–351` (two half-zone till commits equal one legacy full-field
  till, `1000 × 0.5`), `:158–175` and `:266–299` (idempotency/replay).

## Gap

- Composition is table-tested for `till` and the generic factor, not for `mulch`, `roll`, `weed`,
  `stone_pick`, `bale_straw`, nor for `applyZoneDECommit` field-scalar equivalents. The
  implementation uses the same factor for all multiplicative ops and explicit final-zone guards
  for the integral ops, so this is a verification-coverage gap (committed-artifact), not a
  correctness defect.
- The agent has no *pre-commit* composition preview (stages 1–2), so it cannot watch the expected
  multiplier before acting; it can only observe `residueKgHa`/`stoneLoad` after commits via
  `get_observation`.

## Fix

- Extend `tests/unit/engine/work-orders-zones.test.ts` with a table over all
  `ZONE_COMMITTABLE_OPS` asserting `finalScalar ≈ legacyScalar` within float tolerance, plus an
  `applyZoneDECommit` parity row.
- Add the `previewZoneCommit` read view (stage 1/2 fix) so composition is watchable pre-commit.

## Design-doc anchors

- `lat.md/scheduler.md#Coverage encoding and zone commits` (lines 35–41).
- `lat.md/scheduler/README.md#Zone commits (realism/03, Agent C)` (lines 31–40).
