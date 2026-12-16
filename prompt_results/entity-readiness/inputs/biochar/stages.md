# biochar - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and catalog
All gates pass. Engine profile plus catalog row. Finding B-4 (Low): price authority duplicated.

## Stage 2 - Purchase and inventory
All gates pass. Order debits cash once and delivers units; a rejected order posts nothing.

## Stage 3 - Application mechanics
All gates pass. `applySoilAmendment` stores a capped dated record with the 730-day authored span; `amendmentUptakeFactor` 1.07 and `amendmentWaterFactor` +0.12 are consumed in agronomy.

## Stage 4 - Best and worst use
All gates pass. Active vs out-of-window use differs; over-application books the published waste penalty; stacking is bounded by `MAX_AMENDMENTS_PER_FIELD` and `MAX_AMENDMENT_UPTAKE_FACTOR` (1.2).

## Stage 5 - Enterprise interaction
All gates pass. The uptake factor multiplies crop quality in `agronomy.ts#createAgronomySystem`.

## Stage 6 - Observation and alerts
All gates pass. `#amendmentAlerts`; `get_amendment_status` returns records verbatim.

## Stage 7 - Failure modes and recovery
Gates: E/R/X/F/O pass; S partial; P pass. `OUT_OF_WINDOW` is unregistered (B-1); expired records are never pruned (B-2).

## Stage 8 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed response run executed.
