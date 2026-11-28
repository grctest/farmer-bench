# Stage 3 — Grade multiplier

Design intent: `gradeMultiplier` on the sale path must consume the lot grade.

Current source: `gradeMultiplier` is defined at `engine/market-sale-paths.ts:316-320`, derived from `GRADE_MULTIPLIERS` (`:305-313`) built from the canonical `GRADE_DISCOUNTS` table (`grade-discounts.ts:21-65`, e.g. `free-range A: 0` at `:37`, `cull: 0.65` at `:64`). Live callers include `registry-livestock-sales.ts:204,207,528` (product grade floor for honey/eggs/meat) and `animal-enterprises.ts:252` (wool). Runtime probe: `gradeMultiplier('free-range A')=1`, `gradeMultiplier('A')=1`, `gradeMultiplier('cull')=0.35` (floored at 0.25). [runtime-probed]

Verdict: **works.** The shell/housing grade is consumed by the sale path. [source-verified + runtime-probed]
