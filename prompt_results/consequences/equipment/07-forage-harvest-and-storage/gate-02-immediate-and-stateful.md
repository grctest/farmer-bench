# Gate 2 — Immediate and stateful

**Verdict: Pass (with one incorrect-state defect, F1).** Each trigger produces a persisted mutation on an implement/order/field/forage lot/storage/feed/liability field in the same tick or the following Night.

## First persisted effects by trigger

| Trigger | Public action | First persisted mutation | Persisted field(s) | Source symbol | Evidence |
|---|---|---|---|---|---|
| `mow_forage` completes | `manage_forage schedule` -> scheduler completion | New windrow record | `extendedSystems.forage.fields[]` (`fieldId`, `moisturePct`, `qualityPct`, `rainHits`, `status:'curing'`), `field.lastForageCutYearIndex/Day` | `engine/forage.ts#beginForageCut` | source-verified |
| `rake_forage` completes | same | Windrow `qualityPct` +2 (bounded ≤100) | `forage.fields[i].qualityPct` | `engine/forage.ts#applyForageWorkOrderCompletion` | source-verified |
| `bale_forage` completes | same | `hay` inventory row + `ForageLotRecord`; storage `costCentsPerKg` charge; windrow `status:'baled'` | `inventory[]` (`quantity`, `valueCents`, `grade`, `foragePriceFactor`, `storageQuality`), `forage.lots[]`, `forage.lotSequence++` | `engine/forage.ts#baleForage` | source-verified |
| Bale refused at severe moisture | baling order blocked | Structured `FORAGE_BALE_BLOCKED` notice; order requeued; `reverseWorkOrderCosts` | `notices[]` (`blockedOrderId`, `blockedCode`, `resumable:true`), work order status | `engine/forage.ts#forageBaleBlockedNotice`, `engine/scheduler/index.ts` | source-verified |
| Storage full | baling order blocked | `STORAGE_FULL` blocked notice, no inventory/lot move; alternate `nextStorage` suggested | same notice | `engine/forage.ts#baleForage` | source-verified |
| Night | `advanceForageNight` | Windrow curing, spoilage loss, combustion loss, test results | `forage.fields`, `forage.lots`, `inventory`, `ledger`, `notices` | `engine/forage.ts#advanceForageNight` | source-verified |
| Breakdown | machinery tick | `outOfService:true`, `readyTick`, `partsStatus`, `workshopJobId`, paused order, spill record | `machinery.machines[]`, `workOrders[].status='paused'` | `engine/machinery-system.ts#createMachinerySystem` | source-verified |
| Water/rain exposure | overnight curing | Rain raises windrow moisture and lowers `qualityPct` (-6) | `forage.fields[i]` | `engine/forage.ts#cureWindrowDay` | source-verified |
| Roll on wet ground | `roll` completion | Crust accumulator + `yieldPotentialPerAcre ×0.97` | `field.cropStand.crust*`, `yieldPotentialPerAcre` | `engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Mulch | `mulch` completion | `residueKgHa *= 0.6` (x condition factors), compaction bump on saturated/frozen | `field.residueKgHa`, `field.compaction` | `engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Cover termination | `terminate_cover` completion | `cropStand` removed; N credit; residue; weed seedbank ×0.85 | `field.soil`, `field.residueKgHa`, `field.weedSeedbank` | `engine/crop-operations.ts#applyCoverTermination` | source-verified |
| Calibration overdue on mow | `applyCalibrationConsequences` | Notice emitted; quality subtract 0 because `mowerSettings` undefined | `notices[]` only (F3) | `engine/machinery-system.ts#applyCalibrationConsequences` | source-verified |
| Baler calibration | completion | 6% quality subtracted from every bale regardless of the baler's own stamp (F1) | `forage.lots[].qualityPct`, lot `valueCents`, inventory `valueCents` | `engine/forage.ts#applyForageWorkOrderCompletion` | source-verified |

## Bound/terminal consumption chain (worst case)
1. `mow_forage` on a wet day -> `beginForageCut` sets `moisturePct` in 55–88%.
2. Windrow curing Night loop advances daily, tracks `rainHits`.
3. `bale_forage` at 18–21.9% -> lot `combustionRiskPct` 0–100%, `moisturePct`, `qualityPct`.
4. Night combustion roll can burn up to `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2` of the lot per hit (bounded by remaining kg); posts `losses`/`inventory`; emits `FORAGE_COMBUSTION`.
5. Storage spoilage subtracts `floor(trackedKg * dailyLossRate)` per Night; `qualityPct` floors at 30; lot `depleted` at `<= 1e-9` kg.
6. If the herd has a winter demand and `forageBudgetClosure.emergencyFeedKg > 0`, Night posts an emergency feed purchase (if funded) or `FORAGE_FEED_PURCHASE_UNFUNDED`.
All terminal states exist (`depleted`, paid/unfunded notice, zero cash) and are deterministic per seed.

## Findings affecting this gate
- **F1** — the baler stamp is read from the tractor, not the working baler, so the 6% loss is unconditional.
- **F8** — the severe-moisture `heating` path cannot be reached because baling is refused at `>= 22%`.

## Source anchors
`engine/forage.ts#beginForageCut`, `#baleForage`, `#advanceForageNight`, `#applyForageWorkOrderCompletion`, `#forageBaleBlockedNotice`; `engine/machinery-system.ts#createMachinerySystem`, `#applyCalibrationConsequences`; `engine/crop-operations.ts#applyFieldOperationCompletion`, `#applyCoverTermination`; `engine/scheduler/index.ts` completion block; `engine/state/invariants-extra.ts#assertForageState`. All `source-verified`.
