# lime - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and catalog
All gates pass. `lime` is a row of the five-product soil-amendment catalog; price from the catalog; caller price not trusted.

## Stage 2 - Purchase and inventory
All gates pass. Order debits cash once and delivers tonnage; a rejected order posts nothing.

## Stage 3 - Application mechanics
All gates pass. `soil.ts#applyLime` raises pH; a surface pass earns the 30% curve until tillage incorporation gives full credit.

## Stage 4 - Best and worst use
All gates pass. Over-application is capped by `LIME_PH_CEILING`; stale lime carries a ceiling drag (`limeStaleStatus`, `limeStalenessYieldFactor`); a lime booking reports sufficiency-band and stale warnings as advisory only.

## Stage 5 - Enterprise interaction
All gates pass. pH sufficiency feeds `phQualityFactor` and crop growth.

## Stage 6 - Observation and alerts
All gates pass. Field status shows pH, target band, lime rate and spreader state; the lime card prefills purchase/spread actions.

## Stage 7 - Failure modes and recovery
Gates: E/R/X/F/O pass; S partial; P pass. `LIME_AGRONOMIC_WINDOW_CLOSED` is emitted but unregistered (L-8), so it can classify as a harness error.

## Stage 8 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed lime response run executed.
