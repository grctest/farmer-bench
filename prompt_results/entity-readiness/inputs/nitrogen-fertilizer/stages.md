# fertilizer-n - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and catalog
All gates pass. `fertilizer-n` is one row of the three-product fertilizer catalog; `isFertilizerProductId` validates it; price comes from the catalog and a caller price is not trusted.

## Stage 2 - Purchase and inventory
All gates pass. The input order tool debits cash once, adds integer units with a delivery day, and a rejected order posts nothing (`src/farmbench/engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders`).

## Stage 3 - Application mechanics
All gates pass. `fertilizerNutrientApplication` converts product rate to N; `soil.ts#applyNutrients` moves it into the pool; retention is bounded by `nitrogenRetentionForApplication` (fall/split/incorporation).

## Stage 4 - Best and worst use
All gates pass. Over-application burns (N burn ratio), fall N on warm/wet soil is gated and leaches, unincorporated urea drops to 0.55 after rain, stale lime lowers pH sufficiency. Observable through nutrient advice and burn readouts.

## Stage 5 - Enterprise interaction
All gates pass. `cumulativeBetaUptake` distributes demand, `applyCropNutrientUptake` draws it, `settleCropNutrientsAtHarvest` exports at harvest.

## Stage 6 - Observation and alerts
All gates pass. Input market read shows inventory, price, ETA and shocks; field status shows N sufficiency.

## Stage 7 - Failure modes and recovery
All gates pass. Insufficient cash/inventory, rate above `FERTILIZER_MAX_RATE_LB_PER_ACRE`, duplicate or wrong-unit application each refuse specifically.

## Stage 8 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed N response run executed.
