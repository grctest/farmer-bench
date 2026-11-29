# Findings and fixes — harvest-logistics farmer

Severity-ranked findings re-derived from current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e`. Each fix names the owning symbol and carries a proposed positive and negative regression.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks). All evidence **source-verified**; no runtime probe.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V33-01 | High (restated) | STILL OPEN, MECHANISM CHANGED | Cart starvation is alert-only; capacity now fixed at dispatcher, not caller-authored | `harvest-logistics.ts#assignGrainCart:80-113`, `#harvestLogisticsAlerts:235`; `registry/harvest-logistics.ts:35-51`; `scheduler/capacity.ts` |
| V33-03 | High (was Medium) | STILL OPEN, ESCALATED | Straw fate unsettable through public dispatcher and has no residue/nutrient consumer | `registry/harvest-logistics.ts:91-109`; `harvest-logistics.ts#setStrawFate:207-224`; `crop-completion.ts#residueKgHaForHarvest` |
| V33-02 | Medium → resolved | FIXED | Crew booking gates hand-harvest work orders | `registry-work-order-harvest.ts#handHarvestCrewCovers:48-60,491` |

## V33-01 — Cart starvation remains alert-only (High, restated)

**Evidence class:** source-verified.

The prior audit's mechanism — caller-authored `cartCapacityBu` via `registry/harvest-logistics.ts:38` — is **no longer reproducible**: `cartId`/`cart_id` and `cartCapacityBu` occur zero times in `input-schema-fallbacks.ts` and `registry.ts`, so the generated closed `validationInputSchema` (`registry.ts:594-631`, `tool-validation.ts:59-68`, `dispatcher.ts:1291`) rejects them. The handler therefore calls `assignGrainCart` with `cartId:''` and the default `CART_CAPACITY_BU = 250` (`engine/harvest-logistics.ts:13,84`), producing `starvationRisk = 1 - 250/900 ≈ 0.722` for every assignment (`:95-104`). Whole-tree search finds consumers only in `harvestLogisticsAlerts:235` and `assertHarvestLogisticsState:986-987`; `capacityResourcesForState` (`scheduler/capacity.ts`) and `applyCropWorkOrderCompletion` never read cart records, so starvation never reduces throughput or saleable bushels. The High severity is retained for the live advertised mechanic that changes nothing but an alert.

**Fix:** Resolve `cartId` to an owned machine capacity (reject unknown ids, admit `cartId` in the schema) and feed `starvationRisk` into `capacityResourcesForState` or completion throughput.

**Positive regression:** A small cart bound to a real machine reduces completed bushels versus a large cart on the same field. **Negative regression:** An unknown `cartId` is rejected and cannot be neutralised by a caller capacity.

## V33-03 — Straw fate unreachable and unconsumed (High, escalated from Medium)

**Evidence class:** source-verified.

`manage_harvest action=straw` reads `fate` (`registry/harvest-logistics.ts:93`); `fate` occurs zero times in either schema vocabulary file, so closed validation rejects the call before the handler's `bale`/`chop`/`graze` check (`:94-100`). Even if called internally, `setStrawFate` (`harvest-logistics.ts:207-224`) writes `field.strawFate`, whose only readers are `observe-views.ts:1432` and tool status (`registry/harvest-logistics.ts:117-121`); `residueKgHaForHarvest` (`crop-completion.ts`) does not consult it and no bale/grazing work-order caller exists. The advertised capability is now dead at the public boundary, not merely advisory.

**Fix:** Admit `fate` in the `manage_harvest` schema, and pass `field.strawFate` into `residueKgHaForHarvest` (bale removes, chop/graze returns) with a work-order requirement for bale/graze.

**Positive regression:** Bale fate leaves less residue and produces a bale lot; chop returns residue to the field. **Negative regression:** An unsupported fate is rejected with `VALIDATION_ERROR` and leaves the field unchanged.

## V33-02 — Crew booking gates hand harvest (FIXED)

**Evidence class:** source-verified.

`handHarvestCrewCovers` (`registry-work-order-harvest.ts:48-60`) reads `logisticsFor(state).crews` and is called at `:491`; an uncovered hand-harvest window returns `QUEUED` with `HAND_HARVEST_CREW_REQUIRED`, `enablingTool:'activate_work_order'` and `crewEnablingTool:'manage_harvest'`. `crewId` is absent from the schema, so `bookCustomCrew` writes an empty-id booking, but the gate keys on `crewId`/day range only, not on `crewId` value, so the live consumer still works. `hire_contractor` uses `bookContractor`/`settleDueContractorBookings` separately. Machine-harvest crew bookings remain advisory-only (residual).

**Fix (residual):** Extend gating to machine-harvest coordination or mark those bookings `advisoryOnly:true`.

**Positive regression:** A booked crew window allows hand-harvest activation/completion. **Negative regression:** Cancellation before the window posts the penalty once and leaves the order queued; a second cancellation returns `UNKNOWN_BOOKING`.
