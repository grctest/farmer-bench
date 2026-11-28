# Step 4 — Order stability

The fixed system set and code-unit ordering are intact in source; the only real locale-ordering defect is in a planting ranking helper.

## Evidence

- **source-verified:** `src/farmbench/engine/tick.ts:26` `CANONICAL_SYSTEM_ORDER` and `:113` `assertSameSystemSet`; `src/farmbench/engine/systems.ts:144` `standardSystemNames`. Night finance order and observation sorting are documented in `lat.md/design-decisions.md:35-41`.
- **source-verified:** `src/farmbench/core/canonical.ts:181` `compareCodeUnits` sorts object keys, Map keys and Set values by UTF-16 code units; `:176-179` explicitly forbids `localeCompare` for anything reaching hashes, prompts, transcripts, bundles or leaderboards.
- **source-verified:** the only real `localeCompare` in `src/` is `src/farmbench/engine/varieties.ts:324`, the tie-break of `rankVarietiesCanonical`. Its result is placed in tool data (`tools/registry-work-order-planting.ts` `data.rankedVarieties`), which is bounded/digested and recorded in the transcript.
- **runtime-probed:** `rankVarietiesCanonical` with two equal-factor varieties (ids `a-2`, `a-10`) returned `a-10, a-2` on this host, stable under reversed input order. This matches code-unit order here, but ICU/locale variation across hosts is the documented risk; the probe cannot prove cross-host divergence.
- **runtime-probed:** `bun test tests/unit/parallel-determinism.test.ts` → 2 pass, 0 fail; `tests/unit/parallel-rollup-cache.test.ts` → 6 pass, 0 fail.

## Proposed work

Replace the tie-break with `compareCodeUnits(left.id, right.id)` (D1). Do not change any calibrated yield factor.
