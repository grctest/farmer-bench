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
