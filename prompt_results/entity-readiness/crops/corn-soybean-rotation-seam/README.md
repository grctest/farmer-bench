# Corn → soybean rotation seam readiness audit

- **Entity:** the corn→soybean hand-off (history, continuous-corn penalty, rotation acceptance, nutrient hand-off, repeatability)
- **Prompt:** `prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md`
- **Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`)
- **Evidence base:** direct source reads + `lat.md` design docs. No runtime probe, no `bun test`, no model provider, no `lat` CLI (not installed).
- **Seed / ruleset / scenario / horizon:** not fixed; no run executed. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support: largely functional.** History persistence, the continuous-corn penalty and the corn nutrient debit are wired to live harvest callers. The soybean legume N credit is banked at harvest.
- **Economic viability: not established.** No fixed-seed multi-season run was executed, so a corn→soy→corn profit path and year-boundary durability are unproven at runtime.

## Enhancement pass

- **Verdict:** Partially functional -> Partially functional (unchanged; economic viability still not established).
- **Counts:** 3 findings - 3 confirmed, 0 corrected, 0 invalidated, 0 new.
- Every finding was re-derived against current source; no runtime probe was authorised or performed.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|-------|---------|----------|
| 1 | History write | Fully functional | SV |
| 2 | Continuous-corn penalty | Fully functional | SV |
| 3 | Rotation acceptance | Partially functional | SV |
| 4 | Nutrient hand-off | Partially functional | SV |
| 5 | Repeatability | Fully functional (technical), economic unproven | SV |

## Top findings

1. **Medium – `settleCropNutrientsAtHarvest` does not apply soybean fixation; the soybean legume credit is a separate soil bank.** `src/farmbench/engine/crop-nutrients.ts:347` special-cases only `alfalfa`; soybean's 40 lb/ac credit is added in `crop-completion-harvest.ts:617-640` while fixation reduced soil uptake during growth (`crop-nutrients.ts:247`). The prompt's stage-4 description does not match the code; a reconciliation test is warranted.
2. **Low – Dead planting-time rotation-quality helper.** `field-history.ts:644` (`plantingRotationQuality`) and `:669` (`withPlantingHistoryQuality`) have no production caller; the live rotation quality is `refinedRotationQualityFactor` + `zonedRotationPenaltyFactor` in `agronomy.ts:2031-2045`.
3. **Low – Prompt caveat CS-01 is stale.** The continuous-corn penalty now has a live harvest caller (`crop-completion-harvest.ts:603` → `yield.ts:75-90`).

See `findings-and-fixes.md` and `verification.md`.
