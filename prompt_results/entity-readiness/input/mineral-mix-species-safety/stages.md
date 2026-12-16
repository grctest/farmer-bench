# mineral-mix / sheep-mineral - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Catalog identity
All gates pass. Both rows load with distinct copper levels and species scope; a caller-declared composition is not trusted. Finding MIN-03 (Low): composition and species scope are engine-only constants rather than catalog-driven.

## Stage 2 - Purchase
All gates pass. Each purchase posts one expense and creates a uniquely identified mineral lot.

## Stage 3 - Species gate
All gates pass. Cattle mineral on sheep is assessed against the published copper limit (or refused) rather than silently accepted.

## Stage 4 - Toxicity and withdrawal
All gates pass. `assessCopperPoisoning` changes herd health and records `COPPER_TOXICITY_WITHDRAWAL_DAYS` (28); `livestockSaleGate` blocks the sale. Finding MIN-02 (Medium): copper deaths lower herd value without a matching livestock write-off entry.

## Stage 5 - Recovery
Gates: E/R/X/F/O pass; S partial. `sheep-mineral` resolves the deficiency without a second toxicity charge, and withdrawal expiry is observable. Finding MIN-01 (Medium): the same-day copper dose can be re-applied.

## Stage 6 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed mineral run executed.
