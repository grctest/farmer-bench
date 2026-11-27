# Stage 5 — Management practices: best and worst

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective (partial) · Observable ✓ · Settled ✓ · Repeatable ✓ → **Partially functional** (ALF-02, ALF-03).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; `lat.md/crop-operations.md#Interventions`, `lat.md/scheduler.md` are **committed-artifact** intent. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Seedbed/downforce interventions change persisted establishment | `engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `crop-completion.ts:587-603` | source-verified | Effective |
| 17.5 lb/ac seed drawn from catalog and consumed from matching inventory lots; population factor persisted on stand | `registry-work-order-planting.ts#resolveSeedInventory:200-269`, `postPlantingSeedExpense:272`; `crop-completion.ts:640-678` | source-verified | Executed / Settled |
| Wet/frozen seedbed and untrafficable field refused; blocked work stays recoverable and is not silently paid | `registry-work-order-harvest.ts:72-74`; `soil.ts#isTrafficable`; `scheduler/carry-over.ts#autoResumeDecision` | source-verified | Reachable / recoverable |
| Forage cutter exists in equipment catalog with `mow_forage`/`rake_forage` capabilities and a baler with `bale_forage` | `catalog/data/equipment.json:626-647` (`forage_cutter`), `:383-400` (`baler_hay_equipment`); `catalog/equipment.ts:23-25` | source-verified | Exposed |
| **`harvest_field` does not require a crop-scoped forage cutter for alfalfa; only generic `harvest` capability and optional header compatibility are checked** | `registry-work-order-harvest.ts:110-159`; `engine/scheduler/machine-capability.ts:122-189` | source-verified | **Effective ✗** |
| A conditioned windrow and rain-on-windrow are real only in the `manage_forage` seam | `engine/forage.ts#beginForageCut`, `#advanceCuring:304-333`; `tools/registry-work-order-forage.ts:29-67` | source-verified | Effective (forage seam only) |
| **Wet baling at ≥22% is not a hard rejection: salvage bales are minted with a 0.75 moisture factor and 0.5 salvage factor; catalog `elevator_severe_moisture_pct=22` is read only for `bu` grain lots** | `engine/forage.ts#baleForage:447-559` (`salvage` `:461-465`, factors `:477-484`); `catalog/data/grain-handling.json:213`; `tools/registry/markets-tool-sell-spot.ts:304-326` | source-verified | **Effective ✗** (ALF-02) |
| Rejected work rolls back rather than minting a lot; scheduler queue has an activation path | `runner/dispatcher.ts#invokeBatch`; `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified | Recoverable |

## Full trace

- **Public tool/action + schema.** `plant_field`, `harvest_field` (`field_work`), `manage_forage` (`field_work`, `action:'schedule'`, `operation:'mow_forage'|'rake_forage'|'bale_forage'`, `cropId`, `storageId`), `apply_lime`, `fertilise_field`, `activate_work_order`.
- **Registration/availability predicate.** `TOOL_REGISTRY:380`; `manage_forage` at order `24.85` (`registry-work-order-forage.ts:31`) has no state predicate; work-order activation binds qualified resources via `maybeActivateCropWorkOrder`.
- **Handler.** `createPlantingWorkOrder`, `createHarvestWorkOrder` (`registry-work-order-harvest.ts:32`), `forageToolEntries.invoke` (`registry-work-order-forage.ts:39`).
- **Engine mutation.** `applyCropWorkOrderCompletion` (`engine/crop-completion.ts`) settles planting/harvest; `applyForageWorkOrderCompletion` (`forage.ts:590+`) starts/completes forage work; ledger posts seed, fuel, wear, storage.
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` (`mow_forage`/`rake_forage`/`bale_forage` bound as `machine_operator` at `scheduler/index.ts:223-225`); `labor-system.ts:597` nightly forage cure/spoilage.
- **Persisted state and invariants.** `field.cropStand`, `field.trafficable`, `field.soil`, `forage.fields/lots/tests`, inventory lots and ledger; `assertStateInvariants` per tick; `assertForageState` (`invariants-extra.ts#assertForageState`).
- **Observation/alert.** `FIELD_NOT_TRAFFICABLE`, `CROP_NOT_MATURE`, `IMPLEMENT_INCOMPATIBLE`, `FORAGE_BALE_BLOCKED` (`forage.ts#forageBaleBlockedNotice:563`), `needs_activation` with `enablingTool:'activate_work_order'`.
- **Ledger/NAV settlement.** Seed/fuel/bale storage costs post to ledger; graded `harvest_field` lot value into inventory NAV; bale lot value `quantityKg * valueCentsPerKg` (`forage.ts:539`).
- **Source symbols.** `tools/registry-work-order-harvest.ts#createHarvestWorkOrder:32`; `engine/scheduler/machine-capability.ts:122`; `catalog/data/equipment.json:626`; `tools/registry-work-order-forage.ts#forageToolEntries:29`; `engine/forage.ts#baleForage:447`, `#forageBaleBlockedNotice:563`.

## Defects

ALF-02 (High) and ALF-03 (High), plus the machine-scope portion of stage 9: the advertised forage-cutter discipline and wet-baling hard stop are enforced in neither `harvest_field` nor `baleForage`.
