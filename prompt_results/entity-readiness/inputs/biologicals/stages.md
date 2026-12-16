# mycorrhizal_inoculant / seed_treatment - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and catalog
All gates pass. Both profiles exist; catalog rows exist for both.

## Stage 2 - Purchase and inventory
All gates pass. Order debits cash once and delivers units; a rejected order posts nothing.

## Stage 3 - Application mechanics
All gates pass. `applySoilAmendment` stores dated records; uptake 1.12/1.05 consumed in agronomy; stacking bounded by `MAX_AMENDMENTS_PER_FIELD` (6) and `MAX_AMENDMENT_UPTAKE_FACTOR` (1.2).

## Stage 4 - Best and worst use
All gates pass. Active vs out-of-window use differs; over-stacking hits the cap or waste penalty.

## Stage 5 - Enterprise interaction
All gates pass. Uptake factor multiplies crop quality; treated-seed recording is idempotent.

## Stage 6 - Observation and alerts
All gates pass. `#amendmentAlerts`; `get_amendment_status`.

## Stage 7 - Failure modes and recovery
Gates: E/R/X/F/O pass; S partial; P pass. `OUT_OF_WINDOW` unregistered (BIO-1); prepaid planting path bypasses the record cap (BIO-2); expired records unpruned (BIO-3).

## Stage 8 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed response run executed.
