# Stage 3 — Grade multiplier

`gradeMultiplier` is live on the egg sale path, but the lot grade it consumes is a constant `A` stamped by the automated collector, so grading does not discriminate shell quality.

## What works

- `gradeMultiplier` (`market-sale-paths.ts:220-223`) derives from `GRADE_MULTIPLIERS` generated from the single-source `GRADE_DISCOUNTS` table (`:22-37,205-217`); for `A` the discount is 0 → multiplier 1. Production callers include `registry-livestock-sales.ts:161,164,327` and `registry-livestock-bees-storage.ts:70,75`. [[lat.md/enterprise-economics#Chains and sale paths]]
- `registry-livestock-sales.ts:325-334` computes `lotQualityMultiplier` as the minimum `gradeMultiplier` over matching lots (`grade` or `qualityGrade`), so an actual downgraded egg lot would lower cash.
- Egg lots are minted with `grade: 'A'` by the automated collector (`automation-effects.ts:180-184`), which runs nightly via `runNightAutomations` (`automation.ts:127`, `scheduler/index.ts:1273`).

## What is broken or missing for an AI agent

- No tool grades eggs by shell quality: the collector always stamps `A`, so `gradeMultiplier` is a no-op for eggs regardless of shell. The real shell effect flows through a *separate* multiplier (stage 2), so egg grade is a decorative field (F-04).
- The manual `collect_eggs` chore (`species-husbandry.ts:196`) increments dozens but never mints a lot, so an agent without a costly automated collector has no saleable egg inventory at all (stage 6, F-05).
- Unknown grades fall to `gradeMultiplier = 1 - DEFAULT_GRADE_DISCOUNT` (0.95) with a floor of 0.25 (`market-sale-paths.ts:39,41,222`), so a mislabelled egg lot could silently pay 95%.

## How to fix

Grade egg lots from shell quality at collection (e.g. A ≥95%, B ≥80%, C otherwise) so `gradeMultiplier` and `eggShellQualityMultiplier` agree; document or remove the manual-collection gap.

## Evidence

- `src/farmbench/engine/market-sale-paths.ts:22-37,205-223`; `tools/livestock/registry-livestock-sales.ts:325-340`; `engine/automation-effects.ts:180-184`; `engine/automation.ts:127` → `engine/scheduler/index.ts:1273`.
- Probe unavailable (F-07). [[lat.md/livestock#Poultry lifecycle and hatchery]]
