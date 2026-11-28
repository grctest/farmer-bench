# Stage 3 — Beta-shaped uptake over thermal time

Stage-shaped demand curves must draw from real pools.

**Design intent:** `lat.md/nutrient-herd-detail.md#Uptake shapes` documents beta curves over thermal time; `lat.md/crops.md#Nutrients and fertilizer` notes a single early application cannot satisfy late demand.

**What works (source-verified):** `cumulativeBetaUptake` and `betaUptakePeak` (`nutrient-demand.ts`) define stage shapes; `cropUptakeShapes` feeds `nutrientUptakeProfile` (`nutrient-demand.ts:712-762`), and `crop-nutrients.ts:232-280` applies uptake to real pools and daily quality (`agronomy.ts:929-940`). The read tool now publishes peak timing and uptake fractions (Stage 1).

**Caveat (source-verified, Medium):** `crop-nutrients.ts:245-249` credits `max(0, OM−3) × 0.125` to demand separately from the pool flux (F-2, shared with wet-soil N-loss). Otherwise uptake is live and stage-shaped.

**Verdict:** beta uptake is real and observable; one parallel OM credit is unconnected.
