# Sorghum (millet) readiness audit

- **Entity:** `sorghum` field crop ("Sorghum (millet)")
- **Prompt:** `prompts/plan-prompt/crops-06-sorghum.md`
- **Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`)
- **Evidence base:** direct source reads + `lat.md/` design docs. No runtime probe, no `bun test`, no model provider, no `lat` CLI (not installed).
- **Seed / ruleset / scenario / horizon:** not fixed for a run. This is a source-only audit; no fixed-seed 365-day run was executed. Runtime behaviour is marked **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support: fully functional** across all 13 stages on source evidence. Every sorghum-specific symbol named by the prompt exists and is wired to a live caller, and the catalog identity, GDD basis, harvest window, moisture/grade gates and storage profile all match the documented intent.
- **Economic viability: not established.** Source alone cannot prove a fixed-seed 365-day sorghum season reaches terminal state profitably; no probe was authorised. The drought-hedge thesis is source-verifiable in the curves but its economic consequence is not measured.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|-------|---------|----------|
| 1 | Identity, catalog, discovery | Fully functional | SV |
| 2 | Site and soil | Fully functional | SV |
| 3 | Nutrition | Fully functional | SV |
| 4 | Weather and climate | Fully functional | SV |
| 5 | Management practices | Fully functional | SV |
| 6 | Planting calendar | Fully functional | SV |
| 7 | Growth and monitoring | Fully functional | SV |
| 8 | Harvest timing | Fully functional | SV |
| 9 | Harvest execution and grading | Fully functional | SV |
| 10 | Sale economics by grade | Fully functional | SV |
| 11 | Storage, rot, spoilage-to-price | Fully functional | SV |
| 12 | Unsellable / failed output | Fully functional | SV |
| 13 | Profit, invariants, repeatability | Partially functional (technical SV, economic unproven) | SV |

## Top findings

1. **Low – Prompt premise drift: sorghum has an explicit water-stress Ky entry.** `src/farmbench/engine/yield.ts:195-217` (`WATER_STRESS_KY.sorghum = { overall: 0.65 }`) and `waterStressCropIdFor` (`yield.ts:233`) map sorghum directly. The prompt says the entry is absent and relies on a generic fallback; current source and `lat.md/crops.md:47` say otherwise. No code defect.
2. **Low – No-catalog market fallback prices sorghum at 500¢/bu, not the catalog 450¢/bu.** `src/farmbench/engine/markets.ts:313-317` hardcodes `sorghum.basePriceCents = 500` (same literal as corn) while `catalog/data/crops/sorghum.json:64-68` publishes 450. Live runs seed from the catalog (`engine/scenario.ts:638-644,776`), so this only affects no-catalog/tool-fallback paths.
3. **Low – Dead planting-time rotation-quality helper.** `src/farmbench/engine/field-history.ts:644` `plantingRotationQuality` and `:669` `withPlantingHistoryQuality` have no production caller; the live rotation quality is `refinedRotationQualityFactor` + `zonedRotationPenaltyFactor` in `agronomy.ts:2031-2045`. Capability is covered, the helper is dead code.

See `findings-and-fixes.md` for fixes and regression scenarios, and `verification.md` for the evidence method.

## Enhancement pass

- **Original verdict -> enhanced verdict:** Partially functional -> **Partially functional** (no change).
- **Counts:** 3 confirmed / 0 corrected / 0 invalidated / 1 new.
- New `NEW-01` (High): the default zoned harvest path bypasses sorghum's moisture discount, shatter, combine loss and nutrient settlement, and applies a 15.5% zone moisture cutoff that matches neither the 13% ideal nor the 18% severe gate. This corrects the "technical support fully functional across all 13 stages" summary to "fully functional on the whole-field path".
- `SOR-01`..`SOR-03` all reproduce against the current tree. No runtime probe was authorized.
