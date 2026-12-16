# Findings and fixes - harvest logistics

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## V33-01 - High - Grain-cart assignment is alert-only and cart capacity is caller-authored

- **Evidence (SV):** `src/farmbench/engine/harvest-logistics.ts#assignGrainCart` accepts `cartCapacityBu` from the caller (default `CART_CAPACITY_BU` = 250), computes `starvationRisk = clamp(1 - capacity/COMBINE_THROUGHPUT_BU_H, 0, 1)` and appends a record. The only consumers are `#harvestLogisticsAlerts` (medium alert above 0.5) and the `manage_harvest status` read. No scheduler, yield or throughput path calls `logisticsFor`. The cart id is not validated against the machine fleet.
- **Impact:** the advertised coordination lever does nothing to the combine; an agent can assign a "1,000 bu" cart that does not exist with no consequence. Prior note V33-01 reproduces.
- **Fix:** validate `cartId` against a real grain-cart machine and derive capacity from its catalog payload; feed cart shortfall into the scheduler as a combine-starvation delay (or reduced harvest acres per phase) so the risk is priced.
- **Positive regression:** a 250 bu cart on a 900 bu/h combine raises a medium alert and costs throughput; a 900 bu cart removes it.
- **Negative regression:** an unknown cart id is refused and no record is written.

## V33-03 - High - Straw fate is persisted but never consumed

- **Evidence (SV):** `setStrawFate` writes `field.strawFate` (`state/field-state.ts:53`); the only reader is `observe-views.ts:3423`. `residueKgHaForHarvest` and `applyFieldOperationCompletion` do not read it, and no bale/chop/graze work order is created from it.
- **Impact:** `manage_harvest action=straw` advertises residue/nutrient accounting that does not happen. Prior note V33-03 reproduces.
- **Fix:** consume `strawFate` in `residueKgHaForHarvest`/`applyFieldOperationCompletion` (bale removes residue and returns a nutrient debit; chop returns residue; graze returns manure), or remove the action and say it is advisory.
- **Positive regression:** `bale` lowers returned residue and nutrient credit versus `chop` on the same field.
- **Negative regression:** an unset fate returns the legacy residue exactly.

## F33-02 - Medium - Prepaid crew window has no cancellation, credit or expiry alert

- **Evidence (SV):** `bookCustomCrew` posts `contractor_expense`/`cash` immediately for a future window, persists the record and offers no cancellation or refund; `harvestLogisticsAlerts` only reports cart starvation, and no notice fires when a booked window passes unused.
- **Impact:** a rained-out or replanted harvest silently loses the full booking cost with no recovery or disclosure.
- **Fix:** add a cancel action with the published 25% penalty (mirroring `contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT`), and emit an expiry notice when a window ends without covering a hand-harvest order.
- **Positive regression:** cancelling before the window refunds 75% and posts the penalty once.
- **Negative regression:** an unused window that expires produces one notice and no second charge.
