# Stage 4 — Condition (v4)

**Intended behavior (lat.md).** Hazard exposure should drive condition drift and mortality, with fractional risk accumulating (`lat.md/nutrient-herd-detail#Body condition and hazards`).

**Works now (partial improvement).** `hazardMortality` is now included in the night mortality rate (`src/farmbench/engine/livestock-tick.ts:1035`), alongside deficiency (`:1033`), condition and thermal terms. Health penalties are applied at `:1011-1014`.

**Broken / missing (FH-5).** The mortality expression (`:1026-1042`) still has no `healthPct` term, so driving health to zero through moldy feed does not itself raise mortality. `conditionScore` is recomputed from weight each phase (`:933-939`), overwriting any persistent hazard offset. `dailyMortality` still floors sub-1 expected deaths to zero every day (`src/farmbench/engine/livestock-reserves.ts:228-235`). A 365-day screen-vs-hazard run was **not re-executed** in v4, so the head/condition comparison is source-verified only.

**Exact fixes.** Add a health term to tick mortality, accumulate fractional expected deaths before integer loss, and keep a persistent hazard/health condition offset.
