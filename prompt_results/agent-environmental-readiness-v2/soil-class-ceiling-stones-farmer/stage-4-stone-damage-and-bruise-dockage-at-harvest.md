# Stage 4 — Stone damage and bruise dockage at harvest

**Verdict: FUNCTIONAL — stones damage work and dock quality at settlement.**

- Observation gives an actionable comparison: `stoneLoad`, `stoneCeiling` (`src/farmbench/engine/soil-grading.ts#stoneCeilingByCrop:274`, e.g. potato/sugar_beet/dry_bean = 0), `stoneBruiseRiskPct` and the after-pick values (`src/farmbench/engine/observe-views.ts:1692-1707`). `stone_pick` is a real work order operation (`src/farmbench/engine/crop-operations.ts:1517`, `tools/registry-work-orders.ts:351`) available through the generic `start_work_order` tool.
- Bruise dockage: `src/farmbench/engine/crop-completion.ts:1735-1740` computes `stoneBruiseDockagePct(stoneLoad) × stoneDockageSensitivityForCrop` and `soilGradingQualityFactor` (`:1742`, using `stoneQualityFactor`) multiplies it into settled value at `:2162`. Root crops take the 1.5× sensitivity (`soil-grading.ts:228-236`).
- Harvester damage: `crop-completion.ts:2447-2460` rolls `stoneDamageProbability(field.stoneLoad)` (`soil-grading.ts:246-249`, load × 0.1 capped 0.3) on a seeded RNG and posts an 8,500 × load cents repair ledger debit when it hits.
- **Caveat:** `stoneCeilingByCrop` is used for observation/order gating; the dockage itself uses generic sensitivity sets, so a "below ceiling" stone load can still carry nonzero dockage for some crops. Source-verified, not necessarily a defect.

Design intent: `lat.md/crops.md#Soil` (stones), `lat.md/enterprise-economics.md#Varieties and soil grading`.
