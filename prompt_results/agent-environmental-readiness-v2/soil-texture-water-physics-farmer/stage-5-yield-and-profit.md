# Stage 5 — Yield and profit

**Verdict: TEXTURE IS CONSEQUENTIAL, BUT PARTLY THROUGH SOIL CLASS, NOT RAW PHYSICS.**

- Texture-derived water holding reaches yield via the ET-deficit channel (`yield.ts#etDeficitYieldFactor:293`, `agronomy.ts:1432-1435`) and waterlogging quality (`agronomy.ts:1241-1255`). Inherent class also caps yield: `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier:79` is passed into `yield.ts#yieldPotential` (`crop-completion.ts:750, 947-949`), so a coarse/sandy class ceiling applies regardless of management.
- `createSoil` initial P/K/pH also come from texture-linked `INITIAL_NUTRIENTS` (`soil.ts:192, 211-213`), so texture reaches nutrient sufficiency.
- **Finding:** the headline texture mechanic — infiltration at texture-limited capacity — is not live (stage 2), so a sand field and a clay field do not diverge in infiltrated rain under the default 50 mm cap. The most visible "texture effect" at settlement is the soil-class multiplier, not hydraulic physics.
- No published fixed-seed season attributes profit to texture-aware scheduling. `docs/reference/scripted-year-baseline.json` seed 1 is unprofitable; `README.md:3-5` disclaims it as an AI evaluation. **Source-verified from committed artifacts; no runtime probe run here.**

Design intent: `lat.md/enterprise-economics.md#Varieties and soil grading`; `lat.md/design-decisions.md#Comparability contracts`.
