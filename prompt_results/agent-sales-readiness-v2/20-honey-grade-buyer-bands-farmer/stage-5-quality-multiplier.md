# Stage 5 — Quality multiplier

Design intent: a live `honeyQualityMultiplier` must reach the settlement price.

Current source: `honeyQualityMultiplier` is a private helper at `tools/livestock/registry-livestock-sales.ts:192-210` with one live caller at `:511`; it derives the worst state-backed hive grade and returns `gradeMultiplier(grade)` (`:207`). The canonical product-grade authority is `gradeMultiplier` (`engine/market-sale-paths.ts:316-320`) over `GRADE_MULTIPLIERS` (`:305-313`, derived from `GRADE_DISCOUNTS` in `grade-discounts.ts:21-65`). Its value multiplies `baseRevenueCents` at `registry-livestock-sales.ts:975-982`. The prompt's "find live callers" resolves: the helper is live but not exported — F20-03 (Low).

Verdict: **works.** [source-verified + runtime-probed]
