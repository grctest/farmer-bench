# 04. Header and rocks

**Evidence class:** source-verified (no runtime probe).
**Probe parameters (not executed):** seed = run seed, `rulesetId` = `realism_v1`, opening scenario = default starting farm, horizon = 365 days / 1,460 ticks.

## Stage verdict

**Partially functional.** Header selection, crop-scope validation, refusal-versus-priced-mismatch, switch time and capability checks are live and coherent; rock consequences (damage, ledger, downtime, later machine unavailability) are live. The rock-trap avoidance half of the persona is not: nothing in the public surface can engage a trap, and the state seam has no writer.

## Evidence matrix

| Gate | Evidence | Source | Class |
|---|---|---|---|
| `configure_machine` exposed | Single entry order 47.5, `phase: 'M/A/E'`; accepts `machineId`, `attachmentId`/`headerId`, `cropId`, `subTask`, options, combine settings | `src/farmbench/tools/registry/machinery-configure.ts:148` | source-verified |
| Header binding validation | `resolveFleetBinding` requires an owned fleet record and refuses out-of-service, grounded, laid-up, lease-expired, undelivered, overdue-service headers; checks `headerCompatibilityForCrop`, capability and required power; `checkMachineConfigure` refuses mismatched/overweight/oversized fits | `src/farmbench/tools/registry/machinery-configure.ts:190-400`, `:700-830`; `src/farmbench/engine/scheduler/machine-capability.ts` | source-verified |
| Catalog scope (opening fleet) | `grain_header_20ft` scopes `soybean, winter_wheat, oats, barley, canola, dry_bean`; `corn_header_8row` scopes `corn, corn_early, sorghum, sunflower`; both `kind: header`, `capabilities: [harvest]`, `working_speed_kph: 8` | `src/farmbench/catalog/data/equipment.json` | source-verified |
| Switch time charged | `configure_machine` computes `switchHours`/`switchKm` and, when a live order is bound, charges the switch labour to the bound order/operator; response publishes `setupHint`, `switchHours`, `switchLabour` | `src/farmbench/tools/registry/machinery-configure.ts:780-900` | source-verified |
| Order `headerId` | `createHarvestWorkOrder` resolves `headerId`/`header_id`/`header` against the catalog, refuses unknown headers, then runs `headerCompatibilityForCrop(crop_scope, cropId)`; mismatch returns `IMPLEMENT_INCOMPATIBLE` unless `mismatchOverride` is true | `src/farmbench/tools/registry-work-order-harvest.ts:274-330` | source-verified |
| Priced mismatch is reachable | With `mismatchOverride`, the order stores `headerMismatch: true`; `machineCapabilityVerdict` allows the acknowledged mismatch; `harvestToInventory` calls `headerMismatchOutcome(false, price)` and applies 18% quantity loss plus 5% dockage on the surviving bushels | `src/farmbench/tools/registry-work-order-harvest.ts:300-380`; `src/farmbench/engine/scheduler/machine-capability.ts:990-1030`; `src/farmbench/engine/harvest.ts:850-880` | source-verified |
| Mismatch disclosure | `machineCapabilityVerdict` calls `headerMismatchOutcome` on refusal to publish `mismatchLossPct` and `mismatchDockageCentsPerBu` | `src/farmbench/engine/scheduler/machine-capability.ts:994` | source-verified |
| Tautological second check (C32-F4) | `createHarvestWorkOrder` passes `context.catalog.equipment.machines.map(id)` as `compatibleHeaderIds` to `headerMismatchAtOrder`; every known machine (including tractors) is "compatible", so the check can never fire; the real gate is the earlier `headerCompatibilityForCrop` | `src/farmbench/tools/registry-work-order-harvest.ts:352-368`; `src/farmbench/engine/harvest.ts:489` | source-verified |
| Root-crop scope | Root crops require a scoped lifter or bound header; a general combine is refused for `potato`/`sugar_beet` without one | `src/farmbench/tools/registry-work-order-harvest.ts:330-350` | source-verified |
| Rock outcome function | `rockIngestionOutcome({trapEngaged, rockPresent})` returns 25,000¢ and 2 days downtime when rock present and trap not engaged | `src/farmbench/engine/harvest.ts:526-555` | source-verified |
| Rock present from state | `rockPresent` is `(field.stoneLoad ?? 0) > 0`, seeded per field by `initialStoneLoadForTexture`; `get_field_status` publishes `stoneLoad` | `src/farmbench/engine/scenario.ts:712`; `src/farmbench/tools/registry/observability.ts:673` | source-verified |
| Rock-trap engagement has no writer (C32-F1) | `trapEngaged` reads `effectData.rockTrapEngaged` (never parsed from harvest args) or `harvestMachine?.rockTrap?.engaged`; no tool or engine function writes `MachineState.rockTrap`; `get_machinery_status` does not publish it | `src/farmbench/engine/crop-completion-harvest.ts:1137-1150`; `src/farmbench/engine/state/land-state.ts:78`; `src/farmbench/engine/state/foundation-seams.ts:522`; `src/farmbench/tools/registry/machinery.ts:645-820` | source-verified |
| Damage reaches ledger | `postHarvestLedger` posts a repairs debit / cash credit for `rockOutcome.damageCostCents` (25,000¢) for every crop; stone-sensitive crops add a seeded `stoneDamageProbability` extra charge (`8,500 × stoneLoad`) and condition loss | `src/farmbench/engine/crop-completion-harvest.ts:630-665`, `:570-625` | source-verified |
| Downtime and later availability | `applyHarvestDowntime` sets `readyTick` (2 days), `outOfService: true`, `partsStatus: 'ordered'`, `workshopJobId: ROCK-*`; `completeReadyRepairs` returns the unit to service when the tick elapses; binding is refused while down | `src/farmbench/engine/harvest.ts:560-590`; `src/farmbench/engine/crop-completion-harvest.ts:1147-1155`; `src/farmbench/engine/machinery-system.ts:1120-1155` | source-verified |
| Stone prevention path | `start_work_order operation=stone_pick` is accepted, gated on `stoneLoad > stoneCeilingByCrop`, and completes by reducing `stoneLoad` by one via `applyFieldOperationCompletion` | `src/farmbench/tools/registry/scheduler.ts:382`; `src/farmbench/tools/registry-work-orders.ts:978-990`; `src/farmbench/engine/crop-operations.ts:2092-2122` | source-verified |
| Stone alert | Field decision projection raises a stone alert with `stoneCeilingByCrop` guidance | `src/farmbench/engine/observe-alerts.ts:1816-1840` | source-verified |

## Trace

- **Configure path:** `configure_machine` → `resolveFleetBinding` (owned, delivered, serviceable) → catalog crop-scope/power fit → stamps `machine.headerId` / `machine.configure.headerId` and charges switch labour to a live bound order.
- **Order path:** `harvest_field` → `createHarvestWorkOrder` → catalog header lookup → `headerCompatibilityForCrop` → refusal or `headerMismatch: true` (override) → `effectData` persisted → activation via `machineCapabilityVerdict` (`conf`irms/denies header) → dispatch.
- **Settlement path:** `applyHarvestCompletion` → `rockIngestionOutcome` → `applyHarvestDowntime` (machine) + `postHarvestLedger` (25,000¢) + bruise/condition side-effects; `harvestToInventory` applies mismatch 18% loss/5% dockage when flagged.
- **Recovery:** `completeReadyRepairs` clears downtime and resumes `repairResumeWorkOrderIds`; stone_pick removes stone before harvest.
- **Durability:** machine `readyTick`/`outOfService`, order `headerMismatch`, lot quantity and value all persist; NAV reflects damaged condition via `withRecomputedResale`.

## Status

- Exposed: yes
- Reachable: yes for header selection; **no** for rock-trap engagement (C32-F1)
- Executed: yes (header mismatch + rock damage + downtime)
- Effective: yes (losses, ledger, downtime, availability)
- Observable / recoverable: partial (mismatch priced, damage ledgered; trap state unobservable; stone_pick is the only rock remedy)
- Settled / durable: yes
- **Outcome:** partially functional.
