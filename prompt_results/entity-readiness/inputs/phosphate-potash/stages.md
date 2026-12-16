# fertilizer-p2o5 / fertilizer-k2o - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and catalog
All gates pass. Both rows exist in the three-product fertilizer catalog; `isFertilizerProductId` validates them; caller prices are untrusted.

## Stage 2 - Purchase and inventory
All gates pass. Order debits cash once and delivers integer units; a rejected order posts nothing.

## Stage 3 - Application mechanics
All gates pass. `applyNutrients` moves P/K; P runoff threshold 12 kg/ha and K 90 kg/ha via `soil.ts#phosphorusPotassiumRunoffKgHa`; Liebig min sufficiency.

## Stage 4 - Best and worst use
All gates pass. Over-application is capped by the pool/burn thresholds; P/K runoff is charged on managed fields; stale lime lowers pH sufficiency.

## Stage 5 - Enterprise interaction
All gates pass. `cumulativeBetaUptake` and `applyCropNutrientUptake` draw P/K; harvest export is capped by the pool.

## Stage 6 - Observation and alerts
All gates pass. Input market read and field nutrient readouts.

## Stage 7 - Failure modes and recovery
Gates: E/R/X/F/O pass; S partial; P pass. A rate above max is enforced but its `RATE_ABOVE_MAX` rejection is unregistered, so it can surface as a harness error (PK-10).

## Stage 8 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed P/K response run executed.
