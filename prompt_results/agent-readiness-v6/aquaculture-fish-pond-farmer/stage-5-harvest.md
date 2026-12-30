# Stage 5 — Harvest

**Header:** seed not executed (intended `--seed 1`); ruleset `realism_v1`; opening scenario default `buildStartingState`; horizon 365 days / 1,460 ticks. **No runtime probe.**

## Public tools and exact schema

- `create_fish_harvest_work_order` — order 149.5, `livestock`, `M/A/E`. Generated schema: `pondId` + generic keys. Books a **proposed** harvest order for the pond.
- `harvest_fish_pond` — order 151, `livestock`, `M/A/E`. Generated schema: `pondId`, `work_order_id` (canonical; `workOrderId` normalizes), generic keys. Description: *"Harvest a stocked pond into a saleable fish lot against an active harvest work order. … Books a proposed order when none is supplied; activate it before completing."*
- `activate_work_order` — `scheduler` domain, `M/A/E`, `schedulerToolEntries`.

## End-to-end trace (evidence matrix)

| Step | Source symbol | Behaviour / persisted result | Evidence |
|---|---|---|---|
| Work-order creation | `animal-enterprises.ts#createFishHarvestWorkOrder` (L855) | requires a pond with `fieldId`; id `WO-FISH-<pond>-<year>-<day>` via `uniqueNoticeId`; `createWorkOrder({ operation:'harvest', fieldId, acres: pond.acres, effectData:{ kind:'harvest_crop', cropId:'fish' }, plan:{ passes:1, distanceKm:0, fieldEfficiency:1, areaRateAcH: pond.acres, timeHours: pond.acres } })`; appends to `state.workOrders`; returns `QUEUED` / `workOrderStatus: 'proposed'` / `enablingTool: 'activate_work_order'` | source-verified |
| Activation | `registry-work-order-activation.ts#activateOperationWorkOrder` | requires `machineId` and `operatorId` (`W-owner` or employed, qualified, not exhausted); machine must be owned/delivered/serviceable/fuelled; `machineCapabilityVerdict` maps `cropId:'fish'` to `SPECIALTY_HAND_HARVEST_CROPS` and `specialtyHarvestHeader` (first catalog machine with `harvest` capability and `kind` header/specialist/mower); fleet must possess `harvest`; otherwise `IMPLEMENT_INCOMPATIBLE` naming `buy_machine` | source-verified |
| Work order effect | `scheduler/index.ts` (L2688) | `isFishHarvest` is true for `effectData.cropId === 'fish'`; the scheduler **skips `applyCropWorkOrderCompletion`** for it; `applyFieldOperationCompletion` also returns the state unchanged for `harvest` | source-verified |
| Handlers | `crop-animal-expansion.ts` entry 151 | no `workOrderId` → books the proposed order and returns `QUEUED`; with a `workOrderId` and `state.labour` present but zero workers → `NO_CREW` (`hire_worker`); otherwise calls `harvestFishPond`; propagates `enablingTool` | source-verified |
| Harvest engine checks | `animal-enterprises.ts#harvestFishPond` (L1375) | pond exists (else `UNKNOWN_ID`); stocked with `stockedYearIndex/Day` (else `POND_NOT_STOCKED`); season gate `pondActionInSeason` (else `OUT_OF_SEASON`); requires a supplied `workOrderId` found in `state.workOrders` (else `WORK_ORDER_REQUIRED`); order must be `operation === 'harvest'`, same `fieldId`, and **`status === 'active'`** (else `WORK_ORDER_NOT_ACTIVE`, `enablingTool:'activate_work_order'`); `growthDays > 0` (else `NOT_READY`) | source-verified |
| Quantity | `harvestFishPond` | surviving head = persisted `fingerlings` (no double survival); `quantityLb = round(fingerlings × 1.5 × min(1, growthDays/120))`; `<= 0` → `NO_SURVIVORS` | source-verified |
| Grade | `animal-enterprises.ts#fishGrade` (L443) + `harvestFishPond` | health ≥85 → A, ≥70 → B, else C; immature cap: `<60` grown days → C, `<120` → B (never to a higher multiplier); `FISH_GRADE_MULTIPLIER` A 1.1 / B 1 / C 0.85 | source-verified |
| Lot minting | `harvestFishPond` | id `FISH-<pond>-<year>-<day>` resolved by `uniqueNoticeId` against inventory; lot `{ id, productId:'fish', quantity: quantityLb, unit:'lb', valueCents: round(qty × provisionalPrice × multiplier), grade, sourcePondId }`; order set to `complete`; pond stocking fields cleared and `residueLb = round(surviving × 0.1)` | source-verified |
| Observation | `observe-alerts.ts` | `POND_HARVEST_READY` → `harvest_fish_pond`; `get_fish_pond_status.harvestReady`; `get_work_orders`; harvest success returns `quantityLb`, `workOrderId`, `enablingTool: 'sell_fish'` | source-verified |
| Invariants / NAV | `assertExpansionState`; `scoring.ts#collectRawSums` | pond clears stock seam; lot enters `inventory` NAV at `valueCents` (forced haircut 0.85); no ledger posting at harvest | source-verified |

## Defects found

### F14-07 (High) — scheduler completes a fish harvest order without producing a fish lot

`runScheduler` dispatches any `active` order. The fish harvest order is `active` after `activate_work_order`, has `acres / areaRateAcH = 1` hour of work, and `isFishHarvest` makes the scheduler **skip** `applyCropWorkOrderCompletion`. The scheduler therefore marks the order `complete` (and charges fuel/wear) on the next phase tick while the pond is untouched and no fish lot is minted. A later `harvest_fish_pond(workOrderId)` is then refused `WORK_ORDER_NOT_ACTIVE` (`enablingTool: 'activate_work_order'`), so the only way the loop succeeds is to call `harvest_fish_pond` **in the same phase** as activation, before a tick runs. An agent that activates the order and then lets the clock advance (the natural reading of "activate it before completing") silently loses the order.

### F14-17 (Medium) — tool completion bypasses the scheduler charge path

`harvestFishPond` sets the order `complete` itself. When the tool runs in the same phase as activation, the scheduler never processes the order, so no fuel, machine wear or crew hours are charged for the harvest; operator/machine qualification is not re-checked at completion.

## Gate verdicts

- **Exposed / Reachable:** yes.
- **Executed:** broken on the asynchronous path (F14-07); works only synchronously.
- **Effective:** quantity/grade/lot are state-derived and correct.
- **Observable / recoverable:** partial — the refusal is specific, but the lost order is silent.
- **Settled / durable:** the lot persists in inventory and is valued by NAV; the work order status goes stale.
