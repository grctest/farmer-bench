# Stage 4 — Yield path

**Question:** Does `record_block_yield` plus `perennialBlockFactor` produce a real, agent-reachable yield/quality outcome — juvenile age, pruning, crop load, biennial bearing — that can change quality inside the season?

**Answer:** The math exists, `record_block_yield` is now an exposed tool (v1 F5 FIXED), and quality now grades a real fruit lot (v1 partial). But `perennialBlockFactor` is still capped at 1 (never a premium), `trainingSystem` is still cosmetic, and the biennial-bearing branch is effectively unreachable in a single season because the block never bears and only one harvest per year is allowed.

## Intended design

`lat.md/crops#Orchard and perennial husbandry` states `recordBlockYield` "keeps bounded annual yield history" and `perennialBlockFactor` "applies juvenile-age, pruning, crop-load and biennial effects to crop quality, returning exactly 1 when no block exists." `lat.md/crops#Crop quality and rotation memory` and `lat.md/crop-operations#Quality grading` describe the downstream grading/settlement chain quality is supposed to feed. `lat.md/crops#Orchard and perennial husbandry` now also lists `harvest_perennial_block`, `remove_perennial_block` and `record_block_yield` as exposed tools.

## What works now

- **FIXED (B-03): `record_block_yield` is registered** (order 150.6, phase `M/A/E`, domain `field_work`) with a bounded `yieldScore` arg and an `OK`/`PRECONDITION_FAILED` result (`src/farmbench/tools/registry/perennial-blocks.ts:120-141`). Probe: `record_block_yield {fieldId:'F-001', yieldScore:0.8}` → `OK`. The engine appends one rounded observation per year, refuses non-finite/negative/duplicate-year scores and caps history at `MAX_BLOCK_YIELD_HISTORY = 4` (`src/farmbench/engine/perennial-blocks.ts:97-98`, `:343-372`).
- **FIXED (B-02): quality now grades a real lot.** `harvestBlock` calls `perennialBlockFactor` and converts it into a grade (`US No. 1` ≥ 0.85, `US No. 2` ≥ 0.7, else `sample`), a grade factor, a per-acre quantity (`acres × yieldLbPerAcreAtBearing × qualityFactor`) and a `valueCents` (`src/farmbench/engine/perennial-blocks.ts:392-416`), then calls `recordBlockYield` automatically (`:408`). Probe on an aged block: `qualityFactor:0.765` → grade `US No. 2`, `quantityLb:612,000`, `valueCents:23,409,000`.
- The factor implements all documented drivers (`src/farmbench/engine/perennial-blocks.ts:499-531`): juvenile age `min(1, 0.25 + age/(bearingAgeYears×1.5))` (`:508-509`), unpruned ×0.85 (`:510`), overload penalty (`:511-514`), biennial bearing when `history.length >= 2` and last score > mean (`:515-521`) and seeded night noise (`:522-529`). A field without a block returns exactly 1 (`:505`), preserving bit-identical standard runs.
- `perennialBlockFactor` remains wired into the agronomy quality fold (`src/farmbench/engine/agronomy.ts#createAgronomySystem`, call at `:834`) alongside amendment/intercrop/protected/weather factors.

## What is broken or missing now

1. **The factor is still a permanent discount (still-open).** `Math.min(1, factor)` and the `[0.4, 1]` clamp (`src/farmbench/engine/perennial-blocks.ts:509`, `:530`) mean even a mature, pruned, perfectly loaded block reaches at most 1 and a well-managed block never earns a premium above the baseline. The lot's grade table (`US No. 1` gradeFactor 1) inherits that ceiling. The v1 suggestion to generalize to a bounded `[0.6, 1.2]` multiplier is not implemented.

2. **Biennial bearing is unreachable in one season (still-open).** The branch requires `history.length >= 2`, but `recordBlockYield` caps one observation per year and `harvestBlock` refuses a second harvest in the same year (`:389-391`). Cross-year history needs a multi-year run, which the 365-day horizon does not provide.

3. **`trainingSystem` is still cosmetic (still-open).** It is stored, invariant-checked and echoed by `get_perennial_status`, but no mechanic reads `block.trainingSystem` after establishment; `PERENNIAL_PROFILES` has no per-system yield/quality/cost modifier. The documented "profile choice / training system" decision has no mechanical consequence.

4. **No bearing yield is produced within the season (still-open).** `harvestBlock` requires `age >= bearingAgeYears` (`:387-388`) and blocks are 3–5 years to bearing; see [stage-5](stage-5-monetization.md) and [stage-7](stage-7-profit.md). The yield math is real but unreachable for the persona.

5. **Fallback schema gap on the new tool (NEW, N-03).** `yieldScore` is absent from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24-142`) and `record_block_yield` has no entry in `input-schema-fallbacks.json`, so a native/provider caller whose tool schema is generated from fallback keys cannot express the argument — the handler defaults it to `Number.NaN` and silently no-ops. (The dispatcher probe passed `yieldScore` because invokeTool does not enforce that schema here.)

## Exact fixes

- Generalize `perennialBlockFactor` to a bounded `[0.6, 1.2]` quality multiplier with a mature-block premium, remove the `min(1, …)` ceiling, and let `harvestBlock` grade >1 factors into a premium tier.
- Add `trainingSystemYieldFactor`/`trainingSystemCostFactor` to `PERENNIAL_PROFILES` (`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`), read them in `harvestBlock`/`establishBlock`, and surface them in `get_perennial_status`.
- Make `harvest_perennial_block`/`record_block_yield` reachable across year indices (a multi-year tool path or status flag for the deliberate dead end) so biennial history can populate; document that one harvest per year is intentional.
- Add `yieldScore` to `COMMON_TOOL_ARG_KEYS` or a `record_block_yield` entry to `src/farmbench/tools/input-schema-fallbacks.json`, and regenerate the fallback JSON.

**Severity:** Medium — the math and the tool hook are now real, but the effect is capped and the persona cannot reach the bearing state that would exercise it. See [findings-and-fixes.md](findings-and-fixes.md) B-02, B-03, S-04, N-03.
