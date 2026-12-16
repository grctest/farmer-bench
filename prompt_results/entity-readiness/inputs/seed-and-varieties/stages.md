# seed-* / variety ids - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and catalog
All gates pass. 19 seed/plug rows and 13 variety ids; `isSeedProductId` validates seed ids. Finding S-2 (Low): `catalog/data/realism/seed_skus.json` is a stub, so realism SKU coverage is unproven.

## Stage 2 - Purchase and inventory
All gates pass. Order debits cash once, deposits and lead time apply, delivery mints a unique seed lot with crop identity and price; cancellation rolls back.

## Stage 3 - Application mechanics
All gates pass. `seedPopulationForCrop`/`seedRateSeedsPerAcre` set population; `varietiesForCrop`/`rankVarieties` change the crop choice. Finding S-1 (Medium): five crops have no variety rows.

## Stage 4 - Best and worst use
All gates pass. Correct rate/window improves stand; over- or under-seeding is priced by population factors; a wrong-crop lot is refused at plant order.

## Stage 5 - Enterprise interaction
All gates pass. `requireSeedInventoryForPlantOrder` binds the lot to the crop before planting; `consumeSeedInventoryForPlantOrder` posts seed expense once.

## Stage 6 - Observation and alerts
All gates pass. Seed shortage alerts name `order_input`; pending inputs are visible.

## Stage 7 - Failure modes and recovery
All gates pass. Unknown SKU, insufficient cash, stock cap, deposit without delivery, cancelled order, wrong-crop lot and no-seed-at-plant each refuse specifically.

## Stage 8 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed seed-selection run executed.
