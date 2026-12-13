# Findings and fixes - crop insurance policy

Fresh source audit. Ids are this run's. Severity per the prompt rubric.

## CI-1 - Medium - Indemnity yield denominator can double-count acres

- Evidence: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`
  sums `entry.acres` over every current-year `harvestLog` entry for the crop and
  then adds `field.acres` for every field whose stand still carries the crop.
  `actualBuPerAcre = harvestedBu / plantedAcres` feeds `#indemnityCents`.
- Impact: a field that appears both in the harvest log and as a standing crop
  (partial harvest, multi-pass crop, or a stand not cleared after harvest) is
  counted twice in the denominator while its bushels are counted once, lowering
  actual yield and inflating the indemnity. Multiple harvest entries for one
  field do the same.
- Fix: derive planted acres once per field (field history / stand acres) and
  attribute harvested bushels to those fields, or cap the denominator at the
  greater of logged acres and stand acres instead of summing them.
- Regression (positive): one harvest per field pays exactly the shortfall
  against the field's true yield.
- Regression (negative): adding a second harvest-log entry for the same field
  does not increase the indemnity.

## CI-2 - Low - Indemnity price is a static catalog value, not the run market

- Evidence: `#indemnityCentsFromPolicy` uses `policy.harvestPriceCentsPerBu`
  (stamped from `#rmaHarvestPriceCentsPerBu(crop)` at policy creation) or the
  catalog RMA price, falling back to `projectedPriceCents`. The live market
  price (`src/farmbench/engine/market-system.ts#marketPrice`) is never read.
- Impact: the indemnity does not respond to the season's actual harvest price,
  so a market crash or rally is not reflected; the figure is persisted truth
  but not the market truth the prompt asks for.
- Fix: read the live harvest-price average from persisted market state at
  settlement, keeping the catalog value as the documented fallback.
- Regression (positive): a higher live harvest price raises the indemnity on
  the same shortfall.
- Regression (negative): a caller-supplied price argument is still ignored and
  echoed.
