# Stage 3 — Work enabled, crop scope and compatibility

**Stage verdict:** Partially functional (`PH2-001`, `PH2-002`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Harvest order creation checks field, maturity, trafficability, catalog price and full-acre requirement | `tools/registry-work-order-harvest.ts#createHarvestWorkOrder:32-304` (traffic `:72-74`, maturity `:65-71`, acres `:102-109`) | `source-verified` | Reachable | Pass, but partial field refused (`PH2-011`) |
| Explicit `headerId` crop-scope check at order creation | `tools/registry-work-order-harvest.ts:110-140`; `engine/application-constraints.ts#headerCompatibilityForCrop:1075`; `engine/harvest.ts#headerMismatchAtOrder:309-327` | `source-verified` | Reachable | Pass when caller supplies a header |
| **Bound machine's own `crop_scope` is not checked** when no header is bound; fallback is fleet-wide `some()` | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:142-217` (fallback `:202-217`), `#harvestImplementCoversCrop:51-59`; `tools/registry-work-order-activation.ts:561-570` | `source-verified` | Effective | **Fail — `PH2-001` (High)**: a combine can bind a potato order; a potato lifter can bind a sugar-beet/corn order |
| 150 hp / 0.5 h attach / 8 kph travel | `engine/machinery.ts#checkMachineConfigure:463-524`, `#ATTACH_SWITCH_HOURS:431`, `#SWITCH_TRAVEL_KMH:436`; `tools/registry-work-order-activation.ts:625-654` stamps `switchKm`; `tools/registry/machinery-configure.ts:140-160` | `source-verified` | Executed | Partial — power check uses the bound machine's `power_hp`, not the tractor's, so the 150 hp requirement is not enforced in the direction agent tools use |
| Operator qualification and crew-hour binding / queue | `tools/registry-work-order-activation.ts:150-215,571-608`; `engine/scheduler/index.ts:711-760`; `engine/scheduler/work-orders.ts#boundMachineIds`; `engine/scheduler/capacity.ts:65-91` | `source-verified` | Executed | Pass — unqualified/over-fatigue hands rejected; busy fleet queues with `enablingTool` |
| 2 ac/h capacity derived from 1.8 m width / catalog rate | `engine/scheduler/index.ts:598-602` applies `machineWorkRateFactor`, but `areaRateAcH` comes from `tools/registry-work-orders.ts:317-319` defaults (6 m, 6 kph) → `engine/physics.ts:75-78`; `acres_per_hour` read only in `catalog/economics.ts:148-163` | `source-verified` | Effective | **Fail — `PH2-002` (High)** |
| Double-booking guard | `tools/registry-work-order-activation.ts:591-596`; `engine/scheduler/index.ts:740-749`; `engine/state/invariants.ts:842` | `source-verified` | Executed | Pass for active/reserved orders |
| Grounded / laid-up / delivered machine gates | `machine-capability.ts:74-104` checks condition, out-of-service, delivery; **no `laidUp` check** | `source-verified` | Reachable | Partial — `PH2-003` (High, stage 9) |

## Full end-to-end trace

- **Public tool / exact schema:** `harvest_field` (action `harvest`, phase M/A/E, generated closed schema with `fieldId`, `acres`, `machineId`, `operatorId`, `headerId`, `implementWidthM`, `speedKmh`, `frostOverride`, `trafficOverride`); `activate_work_order` (schema in `input-schema-fallbacks.json#activate_work_order`); `configure_machine` (schema includes `attachmentId`, `headerId`, `cropId`, `operation`).
- **Registration / availability predicate:** `fieldWorkToolEntries` and `schedulerToolEntries` in `tools/registry.ts:142,135`; one registration each; no machinery availability predicate in `availableToolsForState:498-517`.
- **Handler:** `createHarvestWorkOrder` → `maybeActivateCropWorkOrder` (`tools/registry-work-orders.ts:1453-1533`) → `activateOperationWorkOrder` (`registry-work-order-activation.ts:60-...`) → `machineCapabilityVerdict` with correctly unwrapped catalog (`:562-566`).
- **Engine mutation:** work order created then reserved/active or queued; machine/header stamps and `switchKm` persisted (`:625-681`); `state.workOrders` and `state.machinery.machines` updated.
- **Scheduler / Night caller:** `engine/scheduler/index.ts#runScheduler:487-...` re-evaluates `machineCapabilityVerdict` for queued dispatch (`:691-710`); night machinery pass applies wear/fuel.
- **Persisted state + invariants:** `WorkOrderState` binding enforced by `invariants.ts:462-465` (machine and operator required) and `:842` (no duplicate bound machine).
- **Observation / alert:** proposed/queued orders surface `activate_work_order` via `engine/observe-views.ts:2068-2099`; stone/trafficability in field observation (`:1282-1324`).
- **Ledger / NAV settlement:** order creation consumes no cash; fuel/wear post on progress (scheduler `:1566-1585`).
- **Callers / rollback / duplicates / units:** rejections (`UNKNOWN_FIELD`, `NO_CROP`, `CROP_NOT_MATURE`, `FIELD_NOT_TRAFFICABLE`, `IMPLEMENT_INCOMPATIBLE`, `NO_OPERATOR`, `MACHINE_BUSY`) return unchanged or queued state; no caller-supplied price/capacity. Source-only.

## Finding references

- `PH2-001` — fleet-wide crop-scope fallback (High).
- `PH2-002` — catalog rate dead (High).
- `PH2-003` — laid-up machine still hitchable (High; stage 9).
- `PH2-011` — partial-field harvest rejected (Medium; stage 6).
