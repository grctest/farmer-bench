# Gate 1 — Triggerable and reachable

## Outcome

**Partially functional (source-verified).**

All four assets can be acquired, configured, refuelled, serviced, calibrated, laid up,
repaired and sold through public tools. The *loader-specific construct gate* (attachment
suitability, overload and tip hazard) is reachable only through `configure_machine` and
is **not** reachable through the public `start_work_order` → `activate_work_order`
construct path, because that path never persists a `subTask` or `actualLoadT`.

## Per-asset reachability

| Asset | Acquire | Configure | Construct order | Fuel/service | Recovery | Sale |
|---|---|---|---|---|---|---|
| `skid_loader` | `buy_machine` / `lease_machine` (id `M-N` via `nextMachineId`) | `configure_machine` accepts `attachmentId`, `subTask`, `actualLoadT`, `misuseOverride` | `start_work_order(operation=construct, structureId|assetId)` + `activate_work_order` | `refuel`, `schedule_maintenance`, `calibrate_equipment(tyres)`, `lay_up_machine`/`unlay_machine` | `repair_machine`, `manage_shop`, `repair_structure`, `repair_infrastructure_asset` | `sell_machine`, `auction_machine` |
| `skid_loader_bucket` | same | same | same (no `subTask` enforced) | phantom 70 L tank on purchase (see F-04) | same | same |
| `skid_loader_blade` | same | same | same (can grade; no dig/lift/carry enforcement on order) | phantom 70 L tank on purchase | same | same |
| `skid_loader_forks` | same | same | same (can lift/carry; no grade/dig enforcement on order) | phantom 70 L tank on purchase | same | same |

## Tool / schema / predicate / handler evidence

| Layer | Symbol | Evidence |
|---|---|---|
| Catalog | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `catalog/data/equipment.json` rows for all four ids | source-verified |
| Opening | `src/farmbench/engine/scenario.ts#buildStartingState` builds opening fleet from `equipment.json.starting_fleet` (10 machines; **none is a loader or attachment**) | source-verified |
| Acquisition | `src/farmbench/tools/registry/machinery.ts` `buy_machine` and `lease_machine`; `nextMachineId` in `src/farmbench/core/ids.ts` | source-verified |
| Configure handler | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` reads `attachmentId`, `subTask`, `actualLoadT`, `misuseOverride` and calls `checkMachineConfigure` | source-verified |
| Configure engine | `src/farmbench/engine/machinery.ts#checkMachineConfigure` → `constructAttachmentGate` (suitability + overload) | source-verified |
| Construct order | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` / `start_work_order`; `WORK_ORDER_OPERATIONS`, `advanceWorkOrder`, `completeWorkOrder` in `src/farmbench/engine/scheduler/work-orders.ts` | source-verified |
| Activation gate | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (re-run each tick by `src/farmbench/engine/scheduler/index.ts` ~1059) | source-verified |
| Night | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (wear, fuel, breakdown, fire, spill, cold, lay-up, maintenance); `advanceInfrastructureNight` via `src/farmbench/engine/automation.ts` (~574) | source-verified |

## Reachability gaps (source-verified)

1. **`subTask`/`actualLoadT` are never persisted on a public work order.**
   `createOperationWorkOrder` builds `constructEffect` for `structureId` and `assetId`
   without `subTask`; `start_work_order`'s input schema has no `subTask`/`actualLoadT`
   key. The loader branch in `machineCapabilityVerdict` is guarded by
   `constructEffect?.subTask !== undefined`, so `constructAttachmentGate`,
   `loaderOverloadWearUpliftPct`, `loaderTipHazardPct` and `loaderOperatorSafetyGate`
   are skipped for every live construct order. (F-01)
2. **No `loader_operation` certification is grantable.** `CERT_EXAM_IDS`
   (`src/farmbench/engine/workforce.ts`) and `SAFETY_CERTIFICATIONS`
   (`src/farmbench/engine/safety.ts`) do not include `loader_operation`, the value
   required by `machineCapabilityVerdict` and `loaderOperatorSafetyGate` (`labor.ts`).
   (F-02)
3. **`skid_loader`/attachments are not in `starting_fleet`**, so the default seed-1
   baseline has no opening instance; a purchase or lease is a precondition for every
   loader chain. The prompt's "opening instances" premise is false here. (F-06)

## Per-asset consequence decisions (explicit)

| Asset | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| `skid_loader` | wear/fuel per pass; breakdown `outOfService`; fire −25/+5d; spill record | condition → grounding at 40; service overdue at 100 h; cold exposure ≤8%/night cap 6 | all bound construct orders pause; shared capacity pinned | `condition`, `engineHours`, `fuelTankL`, `outOfService`, `readyTick`, stamps survive rollover | `MACHINE_BREAKDOWN`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`, `SERVICE_DUE`, `MACHINE_FIRE`, `MACHINE_SPILL` | refuel, `schedule_maintenance`, `repair_machine`, fire/spill cleanup | condition→resale/NAV; leased/lien/in-use refused | ledger posts once; `company`/NAV via resale |
| `skid_loader_bucket` | wears as working implement; no separate fuel burn (bound power unit burns) | condition falls with hours; no attachment structural-break curve | binds to loader; blocked if grounded/out of service | `condition`, `engineHours`; **phantom tank** (F-04) | grounded/out-of-service reasons from capability verdict | `repair_machine`; reconfigure | condition→resale; can be sold separately | sale/purchase ledger; no phantom fuel debit at Night |
| `skid_loader_blade` | same as bucket; intended `grade` only | same; no structural break | same; suitability unenforced on public order (F-01) | `condition`, `engineHours`; phantom tank (F-04) | same | `repair_machine`; reconfigure | condition→resale | same |
| `skid_loader_forks` | same as bucket; intended `lift`/`carry` | same; no structural break | same; misuse unenforced on public order (F-01) | `condition`, `engineHours`; phantom tank (F-04) | same | `repair_machine`; reconfigure | condition→resale | same |

## Gate verdict

- Triggerable/reachable for fuel, service, wear, breakdown, fire, spill, repair,
  resale, infrastructure inspection/failure/repair: **yes** (source-verified).
- Triggerable/reachable for wrong-attachment, overload, operator-safety and tip/rollover
  consequences on a live construct order: **no** (source-verified gap).
- Evidence class: **source-verified**; runtime not re-probed.

