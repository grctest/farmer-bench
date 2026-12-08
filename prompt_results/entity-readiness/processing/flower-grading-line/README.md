# Flower grading line - entity readiness audit

Entity: the intended `flower_grading_line` ("Flower bunch grading / cooling / packing line").
Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

Partially functional -> **Partially functional** (unchanged after re-verification).

- Technical support: **Partially functional.** A flower grading capability exists, but not as the named `PROCESSING_LINES.flower_grading_line`: it is `POSTHARVEST_LINES.flower_grading`. Florist a/b/c/cull grades, caller-proof pricing and a `bouquet` value-added line all exist. However grading assigns one grade per lot (no a/b/c/cull sorting), cooling and packing are not stages of the grading line, and the bouquet line consumes raw flower lots rather than graded bunches.
- Economic result: **Not verifiable.** No dispatcher probe was run.

## Premise corrections (source-first)

- The prompt states "the current source has no flower grading line and no florist grades". That is **false in current source**: `POSTHARVEST_LINES.flower_grading` exists (`src/farmbench/engine/postharvest.ts:90-100`), `FLOWER_GRADES` includes `florist_a/b/c/cull` (`src/farmbench/engine/flower-contract.ts:33-38`), `flowerHarvestGrade` emits them (`src/farmbench/engine/flower-quality.ts:75-78`), and `GRADE_DISCOUNTS` prices them (`src/farmbench/engine/grade-discounts.ts:61-64`).
- FG-01 (cull barred from premium outlets) is verified resolved: cull gating at `src/farmbench/tools/registry/market-channels.ts:184` and `src/farmbench/tools/registry/markets-specialty.ts:1125`.

## Files

- `stage-01-identity-catalog-discovery.md`
- `stage-02-intake-capacity.md`
- `stage-03-grading.md`
- `stage-04-cooling-packing.md`
- `stage-05-bouquet.md`
- `stage-06-caller-proof-pricing.md`
- `stage-07-nightly-decay.md`
- `stage-08-labour-energy-packaging.md`
- `stage-09-observation-enabling-tool.md`
- `stage-10-nav-resale.md`
- `stage-11-failure-modes.md`
- `stage-12-profit-invariants.md`
- `findings-and-fixes.md`
- `verification.md`

## Finding counts

Original: Critical 0 - High 3 - Medium 1 - Low 1.

## Enhancement pass

Re-derived from current source (no runtime probe). Dispositions: 3 confirmed, 2 corrected, 0 invalidated, 1 new.

- Confirmed: FG-A, FG-B, FG-C (all High).
- Corrected: FG-D (scope: bouquet also accepts graded lots), FG-E (scope reduced: status now reports graded-lot age/shelf life).
- New: NEW-01 (Medium) - finished flower goods bypass the persisted florist grade at `sell_product`/`sell_direct`.
- Enhanced counts: Critical 0 - High 3 - Medium 2 - Low 1.

Details and evidence: `findings-and-fixes.md`; method and limits: `verification.md`.
