# Stage 9 — Harvest execution and quality grading

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective (partial) · Observable ✓ · Settled ✓ · Repeatable ✓ → **Partially functional** (ALF-02, ALF-03).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; `lat.md/crop-operations.md#Quality grading`, `lat.md/crops.md#Forage enterprise` are **committed-artifact** intent. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `harvest_crop` work order rejects unknown/incompatible headers via `headerCompatibilityForCrop` | `tools/registry-work-order-harvest.ts:110-159`; `engine/scheduler/machine-capability.ts:169-189`; `engine/application-constraints.ts#headerCompatibilityForCrop` | source-verified | Reachable |
| **No crop-scoped forage-cutter requirement on `harvest_field` for alfalfa: generic `harvest` capability suffices; header is optional** | `registry-work-order-harvest.ts:110-159`; `machine-capability.ts:122-140`; `catalog/data/equipment.json:626-647` | source-verified | **Effective ✗** |
| `alfalfaForageQuality` grades US No.1 ≥0.85, US No.2 ≥0.7, else sample; values persist on each lot | `engine/crop-quality.ts#alfalfaForageQuality:305-327`; `harvestQualityOverlay:439-452`; `crop-completion.ts:1168-1181`, `:1245-1248` | source-verified | Effective / Settled |
| Expected yield 6 t/ac persisted as integer tonnes | `catalog/data/crops/alfalfa.json:40-43`; `crop-completion.ts:658-661` (`yieldUnit:'t'`), `:1155-1160`; `harvestToInventory` (`engine/harvest.ts:418`) | source-verified | Effective |
| Rejected work rolls back; no lot minted on refusal | `runner/dispatcher.ts#invokeTool` / `#invokeBatch`; `registry-work-order-harvest.ts` early returns at `:41-101,255-268` | source-verified | Recoverable |
| A cut on a perennial stand regrows instead of destroying the stand | `crop-completion.ts:1262-1283` (stand reset to `planted`, gdd/quality reset, valuation retained) | source-verified | Effective |
| Rain on the windrow and wet baling are graded only in the `manage_forage` seam; the graded `harvest_field` lot never sees them | `engine/forage.ts#advanceCuring:304-333`, `#baleForage:447-485`; vs `crop-completion.ts#estimateHarvestMoisture:374-379`, `crop-quality.ts#harvestQualityOverlay:439-452` | source-verified | **Effective ✗** (ALF-01/03) |

## Full trace

- **Public tool/action + schema.** `harvest_field` (field_work, M/A/E, `fieldId`, `acres`, `headerId`, combine/header settings, `trafficOverride`, `frostOverride`); `manage_forage action:'schedule'` (`operation:'mow_forage'|'rake_forage'|'bale_forage'`, `storageId`); `manage_forage action:'test'`.
- **Registration/availability predicate.** `TOOL_REGISTRY:380`; `maybeActivateCropWorkOrder` (`tools/registry-work-orders.ts`) requires runnable machine/operator or queues with `enablingTool:'activate_work_order'`.
- **Handler.** `createHarvestWorkOrder` (`registry-work-order-harvest.ts:32`) and zoned variant `:311`; forage handler `registry-work-order-forage.ts:39`.
- **Engine mutation.** `applyCropWorkOrderCompletion` mints one graded lot (`harvestToInventory`, `crop-completion.ts:1152-1238`), posts ledger for rock damage `:1321` and harvest costs, resets the perennial stand `:1262-1283`; `applyForageWorkOrderCompletion` mints a provenance + `hay` kg lot (`forage.ts:496-559`).
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` (operation `harvest` and forage operations bound `machine_operator` at `:223-225`); night `labor-system.ts:597`.
- **Persisted state and invariants.** `InventoryLotState` id `L-${order.id}`, `grade`, `quantity`, `unit:'t'`, `valueCentsPerUnit`, `storageQuality`; `assertStateInvariants` validates lots and stand valuation.
- **Observation/alert.** `Observation.saleableLots` exposes `grade`, `gradeDiscountRate`, `netQuoteCentsPerUnit`, `spotQuoteSource`, `enablingTool:'sell_spot'` (`observe-views.ts:352-407`); forage test RFV appears in `manage_forage status`.
- **Ledger/NAV settlement.** Lot value in inventory NAV; `sellSpotLot` (`markets.ts:654`) applies `settledLotPriceCents` and posts cash/receivables.
- **Source symbols.** `tools/registry-work-order-harvest.ts#createHarvestWorkOrder:32`; `engine/scheduler/machine-capability.ts:122`; `engine/crop-quality.ts#alfalfaForageQuality:305`; `engine/crop-completion.ts:1152`, `:1262`; `engine/forage.ts#baleForage:447`.

## Defects

ALF-02 (High) and ALF-03 (High): grading itself is live and persistent for the crop lot, but the forage-cutter scope and rain/wet-bale grading live in a second seam the graded lot never enters.
