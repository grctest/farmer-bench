# Stage 4 — Yield path

## Intended behavior

`recordBlockYield` should keep bounded annual yield history for biennial-bearing decisions, and `perennialBlockFactor` should fold juvenile age, pruning, crop load, and biennial bearing into crop quality. `lat.md/crops#Orchard and perennial husbandry`: `recordBlockYield` "keeps bounded annual yield history" and `perennialBlockFactor` "applies juvenile-age, pruning, crop-load and biennial effects to crop quality, returning exactly 1 when no block exists."

## What works now

- `recordBlockYield` (`src/farmbench/engine/perennial-blocks.ts:342-371`) is an exposed tool `record_block_yield` (`src/farmbench/tools/registry/perennial-blocks.ts:197-218`); it bounds history at `MAX_BLOCK_YIELD_HISTORY = 4` (`:99`), rejects invalid and duplicate-year scores, and stores `{year, score}`. `yieldScore` is in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:75`), so native callers can express it. Probe: `record_block_yield {fieldId:'F-001', yieldScore:0.8} -> OK` (v2's N-03 is fixed); duplicate-year call -> `PRECONDITION_FAILED`.
- `harvestBlock` calls `recordBlockYield` automatically (`:407`), so a real harvest populates history.
- `perennialBlockFactor` (`:552-584`) applies juvenile age, the `×0.85` unpruned penalty (`:563`), crop-load penalty above target (`:564-567`), the biennial-bearing haircut when `history.length >= 2` (`:568-574`), and seeded noise (`:575-582`). It is clamped to `[0.6, 1.2]` (`:583`) - **FIXED since v2**: it is no longer permanently `<= 1`. Probe (direct): age-8 pruned block -> `1.2` (a premium); age-4 pruned apple block -> `0.9`.
- The factor feeds both agronomy crop quality (`src/farmbench/engine/agronomy.ts:865`) and the orchard-lot grade/value (`src/farmbench/engine/perennial-blocks.ts:391-406`). With no block it returns exactly 1 (`:557-558`).

## What is broken or missing now

- **Quality change is real but unreachable in-season (S-01, Critical).** At seed 1, `clock.yearIndex` stays 0 for all 365 days (`src/farmbench/engine/clock.ts:92-93`), so a block established on day 10 is age 1 at scoring. The juvenile branch yields `0.25 + 1/(4×1.5) ≈ 0.417`, floored to `0.6` (`:583`) - always a discount, never the mature premium. Since `harvestBlock` requires `age >= bearingAgeYears` (`:386-387`), the agent cannot observe any quality change on a lot within the season.
- The biennial branch (`history.length >= 2`, `:569`) cannot fire in a single-season run either, because history can only gain one entry per `yearIndex` (`:355`). It is reachable across multi-year runs.
- Training-system `yieldFactor` is published but not applied to the factor or the lot (V3-01); the factor's premium comes only from age.
- `perennialStandValueCents` (`src/farmbench/engine/crop-valuation.ts:57-85`) still values `valuation.kind === 'perennial'` **alfalfa `CropStand`** rows, not orchard blocks. Orchard NAV rides the `structures` bucket instead (`src/farmbench/engine/scoring.ts:535-564`). This is internally consistent (no double count) but the symbol name is misleading for this persona.

## Exact fixes

1. (Critical, product decision) Treat the over-horizon bearing as a deliberate boundary finding; do not extend the horizon. If the tech tree must be playable in-season, add a pre-bearing forward/contract sale path or shorten `bearingAgeYears` in `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` - a design decision, not a bug patch. `get_perennial_profiles` already publishes `noMonetizationPath` so the agent can decline.
2. (Medium) Apply `TRAINING_SYSTEM_FACTORS[system].yieldFactor` in `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (or fold it into `perennialBlockFactor`) so the published yield factor has a mechanical effect.
3. (Info) No fix needed for yield-history persistence, bounds, duplicate-year handling, or the neutral-without-block contract; all are implemented and probe-verified.
