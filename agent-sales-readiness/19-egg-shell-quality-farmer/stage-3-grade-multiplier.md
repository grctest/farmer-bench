# Stage 3 — Grade multiplier

The persona expects a shell grade to be consumed by the sale path. `gradeMultiplier` **is** a live function on the egg sale path — but egg inventory lots never carry a grade, so it always returns 1 for eggs. The shell grade reaches cash only through the separate `eggShellQualityMultiplier` term (stage 2); the advertised "grade multiplier" path is a neutral no-op for this enterprise.

## What works

- `gradeMultiplier` is defined at `src/farmbench/engine/market-sale-paths.ts:217-221` with a bounded grade table `GRADE_MULTIPLIERS` (`:199-214`) and a safe default of `1 - gradeDiscountRate(grade)`; unknown/empty grades stay neutral. [[lat.md/enterprise-economics#Chains and sale paths]]
- It has a live production caller on the livestock-product sale path: imported at `src/farmbench/tools/livestock/registry-livestock-sales.ts:48`, applied per lot at `:231-245`, and folded into `productQualityMultiplier` at `:246-254`, which multiplies catalog revenue at `:551-557`. It also grades honey via `honeyQualityMultiplier` (`:112-125,227-228`).
- Crop sale paths use the related `qualityAdjustedPriceCents` / `settledLotPriceCents` helpers (`src/farmbench/engine/market-sale-paths.ts:61-69,109-192`), which are documented as applying extended grade tables to cash ([[lat.md/enterprise-economics#Chains and sale paths]]). Those are outside this egg lens but confirm the grade-to-cash machinery exists.

## What is broken or missing for an AI agent

- **Egg lots carry no grade.** `collect` books egg inventory with only `id`, `productId`, `quantity`, `unit`, `valueCents` and `origin` (`src/farmbench/tools/livestock/registry-livestock.ts:828-835`); there is no `grade` or `qualityGrade` field. `sellLivestockProduct` therefore calls `gradeMultiplier(null)` and gets 1 (`registry-livestock-sales.ts:235-245`; `market-sale-paths.ts:218`). The grade term is dead weight on eggs even though the helper itself is live.
- **No tool grades eggs.** Grep of `src/` finds `grade` writes only on crop/forage/processed lots and `qualityGrade` validation (`src/farmbench/engine/state/invariants-foundation.ts:135`); the only egg "grade" is a string in the test-only `runHousingPairFixture` (`src/farmbench/engine/grazing.ts:771,838,899`, F-02). An agent cannot call any tool to attach a grade to an egg lot.
- `GRADE_MULTIPLIERS` contains no egg-specific band (e.g. AA/A/B broken-out grades) (`market-sale-paths.ts:199-214`), so even if a grade were written, the table would treat it as an unknown at the 5%-discount default.
- The shell alert says eggs "grade below top price" (`src/farmbench/engine/poultry.ts:495`), which is substantively true only through `eggShellQualityMultiplier`, not through `gradeMultiplier`; the wording invites the agent to look for a grading tool that does not exist.

## How to fix

- Write a shell-derived grade onto the egg lot at `collect` (e.g. `grade: shellGradeFor(shellQualityPct)`) in `src/farmbench/tools/livestock/registry-livestock.ts:828-835`, and add `AA`, `A`, `B`, `C` egg bands to `GRADE_MULTIPLIERS` (`src/farmbench/engine/market-sale-paths.ts:199-214`).
- Keep the single source of truth: either let the lot grade carry the shell value and drop the direct `shellQualityMultiplier` term at `registry-livestock-sales.ts:229-230,252`, or keep both but document that one is a quantity signal and the other a price signal to avoid double-discounting.
- Add an `inspect_egg_grade` read tool that shows the lot's grade and its `gradeMultiplier`, so the agent can verify the grade consumed at settlement.

## Evidence

`src/farmbench/engine/market-sale-paths.ts:199-221`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:48,112-125,227-254,551-557`; `src/farmbench/tools/livestock/registry-livestock.ts:828-835`; `src/farmbench/engine/state/invariants-foundation.ts:135`; `src/farmbench/engine/grazing.ts:771,838,899`; `src/farmbench/engine/poultry.ts:491-497`. Source-verified caller traces across `src/` and `tests/`; no seeded grade probe was run (F-07).
