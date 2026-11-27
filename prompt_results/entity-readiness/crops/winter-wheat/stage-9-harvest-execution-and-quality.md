# Stage 9 — Harvest execution and quality grading

**Verdict: Partially functional.** Combine settings, header coverage, rock ingestion, integer bushel lots, 60 lb/bu test weight, grade/dockage, nutrient export and the 80 bu/ac ceiling are wired. Sprout-damage markings and an automatic `straw_yielding` byproduct lot are absent.

Persona/frame: seed `ww-audit-2026`, `standard`, horizon 730 days, runtime not re-probed.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| `checkMachineConfigure` / `headerCoversCrop` bound a compatible small-grain header | `machinery.ts#checkMachineConfigure:463`, `#headerCoversCrop:527`; `registry-work-order-activation.ts:837-852`; `equipment.json:678` scopes the grain header to winter wheat | source-verified | Executed | pass |
| `combineLossFromSettings`, `COMBINE_SETTING_WINDOWS`, `crackedGrainDockPct`, `applyCombineLoss` wired | `harvest.ts#combineLossFromSettings:189`; `machinery.ts#COMBINE_SETTING_WINDOWS:1033`, `#crackedGrainDockPct:1083`; `machinery-system.ts#applyCombineLoss:736` | source-verified | Effective | pass |
| `applyCombineLoss`, `headerMismatchOutcome`, `rockIngestionOutcome` wire into harvest settlement | `crop-completion.ts:995-1019` (rock), `harvest.ts#harvestToInventory:418-464` (header), `crop-operations.ts` (downtime) | source-verified | Executed | pass |
| Integer bushel quantity and safe-integer guard | `harvest.ts#harvestToInventory:420-454` (`Number.isSafeInteger`) | source-verified | Settled+durable | pass |
| 60 lb/bu test weight and 16% severe gate | `grain-handling.json:59,60` (test weight 60, severe 16); `harvest.ts#harvestGrade:113-135`; sale gate at `markets-tool-sell-spot.ts:304-327` | source-verified | Effective | pass |
| Grade/dockage persisted on the lot | `harvestToInventory` writes `grade`, `valueCents`; `crop-completion.ts:1130-1250` writes quality overlay and `infectionPressure`; grade discounts at `market-sale-paths.ts#GRADE_DISCOUNTS:22-37` | source-verified | Settled+durable | pass |
| Sprout-damage markings persisted | no sprout field or helper in `src/` | source-verified | Settled+durable | **fail** (WW-04) |
| Nutrient export reconciled against soil pool; capped | `crop-completion.ts:873-879`; `crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified | Effective | pass |
| Rejected work rolls back rather than minting a lot | inventory/product consumption is checked before lot creation (`crop-operations.ts`, `registry-work-order-activation.ts`); `invokeBatch` rolls back transactionally (`lat.md/tools.md:17` committed-artifact) | source-verified + committed-artifact | Executed | pass |
| 80 bu/ac ceiling bounds the lot | `crop-completion.ts:577-584` (`yieldPotential` with catalog max 80); `:868-872` (`harvestedYieldPerAcre`) | source-verified | Effective | pass |
| `straw_yielding` produces a real byproduct lot with its own sale path | flag only validated in schema; `bale_straw` is an optional separate work order producing `straw-bedding`, which has no registered sale tool | source-verified | Executed | **fail** (WW-05) |

## Full trace

**Public tool/action + exact schema.** `harvest_field` (field_work, `*`) requires `field_id|fieldId`; optional `headerId`, concave/fan/speed/rotor/sieve, `machine_id`, `operator`, `trafficOverride`. `configure_machine` attaches a scoped header (`machinery-configure.ts:125-143`). `manage_harvest` sets straw fate (`harvest-logistics.ts#setStrawFate:195`). (source-verified)

**Registration/availability predicate.** One `harvest_field` entry; `TOOL_REGISTRY` uniqueness at `registry.ts:432-441`; `providerVisibleTools():520`. Activation checks header scope and machine capability (`registry-work-order-activation.ts:837-852`) and binds machine/operator or leaves the order `proposed` with an enabling tool. (source-verified)

**Handler.** `createHarvestWorkOrder` (`registry-work-order-harvest.ts`); `crop-completion.ts#applyCropWorkOrderCompletion` (`:830-1250`) performs the harvest settlement; `harvestToInventory` (`harvest.ts:418`) creates the lot. (source-verified)

**Engine mutation.** Consumes the mature stand, computes `harvestedYieldPerAcre` from `biologicalYieldPerAcre` and loss factors, settles N/P/K export, grades with `harvestQualityOverlay` + PHI + Fusarium + stone + lime, and appends an inventory lot with persisted moisture/test weight/grade/value. (source-verified)

**Scheduler/Night caller.** `scheduler/index.ts#runScheduler` gates the completion (`systems.ts:166`); Night market-system shrink/grade aging applies from `market-system.ts:293-369`. (source-verified)

**Persisted state + invariants.** `InventoryLotState` fields (quantity, unit `bu`, moisture, testWeight, grade, valueCents, storageStructureId, wet-holding clocks) validated in `state/invariants.ts:380-417,807-894`; `stand` removed from field only after successful settlement. (source-verified)

**Observation/alert.** `get_field_status` publishes stand stage/predicted moisture/weather stress; lot views (`get_inventory`, `get_storage_risk`) publish grade/moisture/mycotoxin risk (`observability.ts:150-179`). No sprout readout; no straw byproduct readout. (source-verified)

**Ledger/NAV settlement.** Lot `valueCents` is the accounted basis; cash at sale is the lesser of basis and the graded market quote (`market-sale-paths.ts#settledLotPriceCents:108-182`); inventory NAV uses lot value (`scoring.ts`). (source-verified)

**Exact source symbols.** `harvest.ts#combineLossFromSettings:189`, `#headerMismatchOutcome:280`, `#rockIngestionOutcome:343`, `#harvestToInventory:418`, `#harvestGrade:113`; `machinery.ts#checkMachineConfigure:463`, `#headerCoversCrop:527`, `#COMBINE_SETTING_WINDOWS:1033`, `#crackedGrainDockPct:1083`; `machinery-system.ts#applyCombineLoss:736`; `crop-completion.ts:577-584,830-879,995-1019,1130-1250`; `crop-nutrients.ts#settleCropNutrientsAtHarvest`. (source-verified)

**Findings touching this stage.** WW-04 (High), WW-05 (High). See `findings-and-fixes.md`.
