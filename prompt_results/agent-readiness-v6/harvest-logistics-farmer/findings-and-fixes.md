# Findings and fixes — harvest-logistics farmer

Severity-ranked findings re-derived from current source at commit `b22a8a34`. Each fix names the owning symbol and carries a positive and negative regression.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). All evidence below is **source-verified**; no runtime probe was run.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V33-01 | High | STILL OPEN | Grain-cart assignment is caller-authored and starvation changes only an alert | `harvest-logistics.ts#assignGrainCart:80-104` / `#harvestLogisticsAlerts:227-236`; `registry/harvest-logistics.ts:38`; `scheduler/capacity.ts#capacityResourcesForState:193` |
| V33-02 | Medium → resolved | FIXED | Crew booking now gates hand-harvest work orders via recorded crews | `registry-work-order-harvest.ts#handHarvestCrewCovers:48-60,485-509`; `harvest-logistics.ts#bookCustomCrew:117` |
| V33-03 | Medium | STILL OPEN | Straw fate has no residue or nutrient consumer | `harvest-logistics.ts#setStrawFate:207-224`; `observe-views.ts:1701`; `crop-completion.ts#residueKgHaForHarvest:487,1356` |

## V33-01 — Grain-cart assignment is caller-authored and starvation changes only an alert (High, STILL OPEN)

**Evidence class:** source-verified.

`manage_harvest action=cart` accepts caller `cartCapacityBu` (default 250, `registry/harvest-logistics.ts:38`) not resolved against any owned/catalog machine. `assignGrainCart` computes and persists `starvationRisk` (`harvest-logistics.ts:95-104`), but whole-tree search finds its only consumers in `harvestLogisticsAlerts:235` and `assertHarvestLogisticsState:985-987`. `capacityResourcesForState` (`scheduler/capacity.ts:193`) and the scheduler do not read cart records, so starvation never reduces throughput or saleable bushels.

**Fix:** Resolve `cartId` to an owned machine capacity in `assignGrainCart` (reject unknown ids), and feed `starvationRisk` into `capacityResourcesForState` or `applyCropWorkOrderCompletion` throughput so it changes harvested quantity, not only an alert.

**Positive regression:** A small cart bound to a real machine reduces completed bushels versus a large cart on an identical field.

**Negative regression:** An unknown `cartId` is rejected; a high-risk assignment cannot be neutralised by passing a large caller capacity.

## V33-02 — Crew booking now gates hand-harvest work orders (FIXED)

**Evidence class:** source-verified.

The prior audit found `bookCustomCrew` charges `contractor_expense` and writes a `CustomCrewBooking` but creates no executable field work. Current source adds `handHarvestCrewCovers` (`registry-work-order-harvest.ts:48-60`), which reads `logisticsFor(state).crews` and is called at `:485-509`: a hand-harvest crop without a covering crew window returns `QUEUED` with `HAND_HARVEST_CREW_REQUIRED`, `enablingTool:'activate_work_order'` and `crewEnablingTool:'manage_harvest'`. The separate `hire_contractor` path still uses `bookContractor` (`contractor-capacity.ts:352`) and `settleDueContractorBookings` (`coop-system.ts:886`). The advertised crew path now has a live production consumer for hand-harvest crops; machine-harvest bookings remain advisory-only (residual, not a new finding).

**Fix (residual):** Optionally extend crew gating to machine-harvest coordination or mark those bookings `advisoryOnly:true`.

**Positive regression:** A booked crew covering the window allows the hand-harvest order to activate and complete.

**Negative regression:** Cancel before the window: penalty posts once and the order stays queued; a second cancellation returns `UNKNOWN_BOOKING`.

## V33-03 — Straw fate has no residue or nutrient consumer (Medium, STILL OPEN)

**Evidence class:** source-verified.

`setStrawFate` persists `field.strawFate` (`harvest-logistics.ts:207-224`), but the only reads are the observation view (`observe-views.ts:1701`) and tool status response (`registry/harvest-logistics.ts:117-121`). `residueKgHaForHarvest` (`crop-completion.ts:487,1356`) computes residue from harvested mass and does not consult fate; no bale/grazing work-order caller exists. Residue/nutrient accounting claims for this tool are advisory seams.

**Fix:** Pass `field.strawFate` into `residueKgHaForHarvest` (bale removes a fraction, chop/graze returns a fraction) and create or require a work order for bale/graze outcomes.

**Positive regression:** Bale fate leaves less field residue and produces a bale lot; chop fate returns residue to the field.

**Negative regression:** Setting an unsupported fate is rejected with `VALIDATION_ERROR` and leaves the field unchanged.
