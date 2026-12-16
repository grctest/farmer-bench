# tmr-ration - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Catalog identity
All gates pass. `tmr-ration` loads with price, components and species scope from the feed catalog; a caller price is rejected/ignored.

## Stage 2 - Purchase and lot
All gates pass. The purchase posts one cash expense and creates a uniquely identified feed lot with the documented quantity.

## Stage 3 - Component gate
All gates pass. `evaluateRation` refuses a mix missing a published component and reports the specific deficiency.

## Stage 4 - Growth or milk reach
Gates: E/R/X/F/O pass; S partial. Completeness scales gain/milk volume through the live species ration path. Finding TMR-02 (Medium): a component-fed TMR still scores as a 0.75 substitute, so a complete ration is discounted; milk fat/protein remain advisory-only (TMR-06).

## Stage 5 - Switch discipline
Gates: E/R/X/F/O pass; S partial. `rationSwitchPenalty` charges transitions. Finding TMR-01 (Medium): a caller-supplied `transitionDays` can shorten the penalty window. Fix: derive the window from persisted ration history only.

## Stage 6 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed TMR feeding run executed.
