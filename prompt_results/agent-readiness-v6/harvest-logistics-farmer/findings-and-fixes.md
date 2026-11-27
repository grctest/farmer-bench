# Findings and fixes

Severity-ranked findings with exact fixes and regression scenarios.

Frame: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

| ID | Severity | Title | Primary evidence |
|---|---|---|---|
| V33-01 | High | Grain-cart assignment is caller-authored and starvation changes only an alert | engine/harvest-logistics.ts#assignGrainCart:80-114; #harvestLogisticsAlerts:227-236; tools/registry/harvest-logistics.ts:38-43; engine/observe-views.ts:2898 |
| V33-02 | Medium | manage_harvest crew booking posts cost but creates no executable field work | engine/harvest-logistics.ts#bookCustomCrew:117-204 (ledger :161-173); tools/registry-work-order-harvest.ts:54 |
| V33-03 | Medium | Straw fate has no residue or nutrient consumer | engine/harvest-logistics.ts#setStrawFate:207-224; engine/state/field-state.ts#FieldState:55; engine/observe-views.ts:1665; engine/crop-completion.ts#residueKgHaForHarvest:487 |

## V33-01 — Grain-cart assignment is caller-authored and starvation changes only an alert (High)

**Evidence class:** source-verified

`manage_harvest action=cart` accepts a caller `cartCapacityBu` (default 250) that is not resolved against any owned machine record; `assignGrainCart` computes `starvationRisk` and persists it, but whole-tree search finds its only consumers in `harvestLogisticsAlerts` and `assertHarvestLogisticsState`. `capacityResourcesForState` and the scheduler do not read cart records, so starvation never reduces throughput or saleable bushels (source-verified).

**Fix:** Resolve `cartId` to a catalog/owned machine capacity in `assignGrainCart` (reject unknown ids), and feed `starvationRisk` into `capacityResourcesForState` or `applyCropWorkOrderCompletion` throughput so it changes harvested quantity, not only an alert.

**Positive regression:** A small cart bound to a real machine reduces completed bushels versus a large cart on an identical field.

**Negative regression:** An unknown `cartId` is rejected with `UNKNOWN_ID`; a high-risk assignment cannot be neutralised by passing a large caller capacity.

## V33-02 — manage_harvest crew booking posts cost but creates no executable field work (Medium)

**Evidence class:** source-verified

`bookCustomCrew` checks window overlap, charges `contractor_expense` and writes a `CustomCrewBooking`, but no work order is created and no Night executor consumes the record. The separate `hire_contractor` path uses `bookContractor` (custom-job-market.ts:158) and `settleDueContractorBookings` (labor-system.ts:702) and can create real field effect. An agent using the advertised crew path pays for coordination that never executes (source-verified).

**Fix:** Have the crew branch call `hire_contractor` with the same window and service, or mark the response `advisoryOnly:true` and stop posting cash until a scheduled item exists.

**Positive regression:** A booked crew produces a scheduled item that Night settles and a field operation that completes.

**Negative regression:** Cancel before the window: penalty posts once and no field work occurs; a second cancellation returns `UNKNOWN_BOOKING`.

## V33-03 — Straw fate has no residue or nutrient consumer (Medium)

**Evidence class:** source-verified

`setStrawFate` persists `field.strawFate`, but the only reads are the observation view and tool status response. `residueKgHaForHarvest` computes residue from harvested mass and does not consult the fate; no bale or grazing work-order caller exists. Residue/nutrient accounting claims for this tool are advisory seams (source-verified).

**Fix:** Pass `field.strawFate` into `residueKgHaForHarvest` (bale removes a fraction, chop/graze returns a fraction) and create or require a work order for bale/graze outcomes.

**Positive regression:** Bale fate leaves less field residue and produces a bale lot; chop fate returns residue to the field.

**Negative regression:** Setting an unsupported fate is rejected with `VALIDATION_ERROR` and leaves the field unchanged.
