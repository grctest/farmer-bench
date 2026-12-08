# Verification

## Fixed evidence setup

- Seed 42 (brief); prompt persona suggests `--seed 1`.
- Current ruleset, standard diversified farm, 365 days.
- No harness, `bun test` or lat CLI was run. Runtime behaviour is **not re-probed**.

## Verified in source

- `eggShellQualityMultiplier` definition and sale use
  (`registry-livestock-sales.ts:225-274, 557-558, 575-583`).
- Shell multiplier folded into revenue (`registry-livestock-sales.ts:1102-1109`).
- `gradeMultiplier` (`market-sale-paths.ts:736-740`) consumed at
  `registry-livestock-sales.ts:559-574`.
- Housing guide matrix and premium (`housing.ts:186-299`), sale use
  (`registry-livestock-sales.ts:284-298, 630-633, 1108`).
- `RANGE_EGG_PREMIUM_PCT` (`grazing.ts:122`) with no consumer.
- Caller price/quality rejection (`registry-livestock-sales.ts:411-447`).
- Shell-quality observation alert (`poultry.ts:799-803`).

## Could not verify

- Exact seeded revenue gap between shell qualities (no run).
- Whether the 96 default is intentional for a particular flock-creation path.

## Queries

- `grep egg` (scoped), `grep eggHousingPremium|productQualityMultiplier`
- `grep RANGE_EGG_PREMIUM_PCT`, `grep HOUSING_GUIDE_MATRIX`
- `grep function gradeMultiplier`
- Reads of `registry-livestock-sales.ts`, `housing.ts`, `market-sale-paths.ts`, `grazing.ts`,
  `poultry.ts`.

## Enhancement pass

### Re-verified (source-verified)

- `eggShellQualityPct ?? 96`: `registry-livestock-sales.ts:234`, fallback `:250`;
  `poultry.ts:370`, `:451`, `:477`.
- Laying-only flock basis: `registry-livestock-sales.ts:229-236`, neutral fallback `:239-252`.
- Shell and lot-grade floors plus contamination floor: `registry-livestock-sales.ts:253-273`;
  folded into `productQualityMultiplier` at `:575-583` and revenue at `:1102-1109`.
- `gradeMultiplier` and `GRADE_MULTIPLIERS`: `market-sale-paths.ts:725-740`; sale caller
  `registry-livestock-sales.ts:559-574`.
- Housing matrix and premium: `housing.ts:186-283`, `:297-299`; sale caller
  `registry-livestock-sales.ts:284-298`, applied `:630-633, 1108`.
- Sale disclosure: `registry-livestock-sales.ts:1416-1435`.
- Caller price/quality rejection: `registry-livestock-sales.ts:408-447`.

### Invalidated

- F19-1: `RANGE_EGG_PREMIUM_PCT` (`grazing.ts:122`) is read at `grazing.ts:1010` in the housing
  pair fixture.

### New

- NEW-01: `eggShellQualityMultiplier(state)` at `registry-livestock-sales.ts:557-558` defaults
  `lots` to `state.inventory`, so unsold egg lots throttle every sale.

### What could not be re-verified

- Exact seeded revenue gaps between shell qualities and the 365-day cash magnitude: runtime not
  re-probed (no dispatcher probe is authorized; fixed setup would be seed 42, current ruleset,
  "standard diversified farm", 365 days).

### Queries used

- `grep RANGE_EGG_PREMIUM_PCT`
- Reads of `registry-livestock-sales.ts`, `housing.ts`, `market-sale-paths.ts`, `grazing.ts`,
  `poultry.ts`.

### Evidence-class summary

- Source-verified: F19-2, F19-3, the F19-1 invalidation and NEW-01.
- Committed-artifact: none used.
- Runtime-probed: none.
- Historical: none.
- Stale references: none.
