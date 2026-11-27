# Stage 3 — Wet-ground compaction uplift

**Verdict: PARTIALLY FUNCTIONAL — the work-order path is real; the harvest-time uplift is under-parameterized.**

- Work-order settlement: `src/farmbench/engine/crop-completion.ts:1073-1103` resolves effective implement weight from the machine/catalog/physics and calls `soil-grading.ts#compactionUplift` with `implementWeightKg`, optional `tyrePressureKpa`, optional `trafficLaneId` and `saturation` (`:93-119`). Wet ground (>0.85 wetness) lifts the base by 0.02 plus weight/pressure terms; controlled traffic halves it. The result raises field compaction (`:1104-`), which `compactionYieldFactor` (`:125-130`) drags up to 25% at harvest.
- Harvest-time wet uplift: `soilGradingQualityFactor` (`:440-445`) calls `compactionUplift` with **only** `saturation` and `waterFilledPoreSpace` — no implement weight or tyre pressure — so `weightTerm = pressureTerm = 0`; the wet base is 0.02 and only when WFPS > 0.85. But the traffic gate blocks field work at WFPS ≥ 0.75 (`src/farmbench/engine/soil.ts#TRAFFICABILITY_MAX_WFPS:408`, `isTrafficable:630`), so the >0.85 branch is largely unreachable for legitimate work.
- **Fix:** pass the harvest machine's weight/tyre pressure through `SoilGradingQualityInput`, or lower the wetness threshold to the trafficability-onset band and document the uplift as a settlement-only smearing term.

Design intent: `lat.md/crops.md#Soil` (grading, compaction), `lat.md/land-water.md#Drainage` (wet ground and trafficability).
