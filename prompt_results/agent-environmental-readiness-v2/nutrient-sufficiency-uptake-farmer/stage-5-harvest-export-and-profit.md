# Stage 5 — Harvest export and profit

**Verdict: FUNCTIONAL LOOP; NO PHYSIOLOGY-SPECIFIC PROFIT PROOF.**

- Harvest export debits pools: `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest:336-` and `src/farmbench/engine/crop-completion.ts:1687` apply the net removal through `applyNutrients`, capped by the available pool (`lat.md/crops.md#Yield and harvest`). The season therefore closes the N/P/K budget.
- Yield is gated by sufficiency through the daily quality product (`agronomy.ts:1508-1510` → `crop-completion.ts:945-953, 2160-2171`), so keeping pools in range has a real settlement consequence.
- **Gap:** no published fixed-seed season compares a physiology-aware fertilization plan against an MRTN-rate or blanket plan on profit. `docs/reference/scripted-year-baseline.json` seed 1 is unprofitable (`profitCents: -20105289`); root `README.md:3-5` disclaims it as an AI evaluation. **Source-verified from committed artifacts; no runtime probe run here.**
- **Gap:** because the read tool hides the limiting nutrient (stage 4), an agent cannot reliably correct the pool that is actually capping growth.

Design intent: `lat.md/enterprise-economics.md#Input cost and yield return`; `lat.md/design-decisions.md#Evidence over claims`.
