# compost - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and catalog
All gates pass. Engine profile plus catalog row; price from catalog; caller price not trusted. Finding C-3 (Low): the price appears in both the catalog row and the engine profile, so they can drift.

## Stage 2 - Purchase and inventory
All gates pass. Order debits cash once and delivers units; a rejected order posts nothing. Finding C-5 (Low): a partial inventory fill is ignored rather than reported.

## Stage 3 - Application mechanics
All gates pass. `applySoilAmendment` charges the fertilizer account and stores a capped dated record; `amendmentUptakeFactor` (1.04) multiplies crop quality, `amendmentWaterFactor` prices water holding, `amendmentNitrogenCredit` reports the slow-release N.

## Stage 4 - Best and worst use
All gates pass. Active vs out-of-window use differs; a third simultaneous application of one id books the published waste penalty.

## Stage 5 - Enterprise interaction
All gates pass. `amendmentUptakeFactor` is consumed in the agronomy system.

## Stage 6 - Observation and alerts
All gates pass. `#amendmentAlerts` surfaces expiry and stale-waste state; `get_amendment_status` returns records verbatim.

## Stage 7 - Failure modes and recovery
Gates: E/R/X/F/O pass; S partial; P pass. `OUT_OF_WINDOW` is unregistered (C-1) and can classify as a harness error; expired records are never pruned (C-2).

## Stage 8 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed amendment response run executed.
