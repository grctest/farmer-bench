# 2. Work enabled and compatibility (power, mount, crop scope, headers/options)

## Scope

The sprayer carries `spray` and `transport_machine`. Verify `checkMachineConfigure` binds it only to spray-capable work, the operator certification gates (`sprayer_applicator` + `wps_handler`) bind before a spray runs, a spray pass actually changes crop_protection state, label/PHI/REI and bee-hazard conditions are consumed, and a spray order with no qualified applicator queues with an actionable path.

## Evidence matrix

| Trace element | Value (source-verified on 2026-12-29) |
|---|---|
| Capability check | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` requires the bound catalog row (mount `self_propelled`) to carry the operation (`spray` / `transport_machine`); otherwise `NO_CAPABLE_EQUIPMENT`. A fleet-wide catalog entry cannot legalise an incapable unit |
| Configure gate | `src/farmbench/engine/machinery.ts#checkMachineConfigure` — capability (`implementCapabilities.includes(operation)`), `required_power_hp`, header `mount`, loader gate, and switch-trip costing; a self-propelled sprayer needs no attachment (`required_power_hp` null) |
| Public creation | `spray_field` (field-work registry, order 15) → `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`) |
| Creation schema | `spray_field` schema/`inputSchema` admits `field_id`, `product_id`, `rate_l_ac`, `growthStageAtApplication`, `nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `tankMixIds`, `expiredStockOverride`, `uncleanOverride`, ticket fields, `operatorId`, `machineId`; aliases normalised; `used` |
| Label/PHI/REI/buffer | `sprayLegalContextWithBuffer` (`tools/work-order-planning.ts`) derives harvest day, hours since application, plant-back elapsed days and buffer distance from persisted state; `checkStandardSprayBlocks` / `checkZoneSprayBlocks` (`tools/work-order-label-checks.ts`) refuse `LABEL_VIOLATION` when PHI/REI/plant-back/setback is breached. `applySprayLabelChecks` records non-legal cuts (wind, max rate, pollinator, inversion, rainfast, temperature, annual rate, stage, RUP) as violations |
| Bee hazard | `pollinatorNoticeActive` is checked; bloom spray without a pollinator notice is flagged (`applySprayLabelChecks`, `bloomSprayHiveRisk`). `pollinatorNoticeActive` and per-field `pollinatorCovered` feed `applySprayWorkOrder` |
| Applicator certification gate (activation) | `src/farmbench/tools/registry-work-order-activation.ts` requires `sprayer_applicator` and `evaluateWorkSafety({task: 'pesticide_handling'})` (which needs `wps_handler`); failures are `NOT_CERTIFIED` / `REGULATORY_BLOCK`. The scheduler's `qualifiesOperator` (`scheduler/index.ts`) also requires both at dispatch time |
| No-applicator behaviour | `createSprayWorkOrder` → `maybeActivateCropWorkOrder` → `bindRunnableCropWorkOrder`: if no qualified free operator, the order is `QUEUED` with `enablingTool: 'activate_work_order'` (or `NO_CAPABLE_EQUIPMENT` naming `activate_work_order`), never silently charged |
| Effect on crop protection | `applySprayWorkOrder` (`src/farmbench/engine/crop-operations.ts`) debits `crop_protection` (inventory drawn by litres), writes `field.cropStand` treatment/pest state, resistance, plant-back/REI stamps and spray residue (`recordSprayResidue`) |
| Scheduler dispatch | `createSchedulerSystem` (`scheduler/index.ts`) binds only `machineCapabilityVerdict`-clean, qualified orders; `auto-dispatch` respects capacity |
| Observation | Observation publishes spray work orders, paused-reason alerts, `sprayStop` and field spray legality reads; `get_work_orders` / `get_field_status` expose label context |
| Persisted state | `workOrders`, `fields[].spray*`, `sprayerHygiene` residue, `cropProtection` ledger account |
| Invariants | `boundMachine` / machine reference invariants; `assertSprayerHygieneState` validates the residue/contamination caps |

## Notes on `transport_machine`

`EQUIPMENT_OPERATIONS` and `WORK_ORDER_OPERATIONS` include `transport_machine`, and `machineCapabilityVerdict` plus `isTruckOperation` accept it; however no provider-visible tool creates a `transport_machine` work order (see [findings-and-fixes.md](findings-and-fixes.md)). The machine's capability is therefore engine-reachable but not publicly creatable.

## Gate verdicts

- **Exposed**: yes for `spray_field`; `transport_machine` is catalogue/engine only.
- **Reachable**: yes — the fleet must own a delivered, serviceable sprayer and a `sprayer_applicator` + `wps_handler` operator.
- **Executed**: yes — handler → capability/label gates → activation/dispatch → crop state.
- **Effective**: yes — `crop_protection` ledger line, field treatment state, residue/REI/PHI stamps; label/PHI/REI and bee checks are consumed.
- **Observable/recoverable**: yes — `QUEUED` with `activate_work_order`, `NOT_CERTIFIED`/`REGULATORY_BLOCK`, `LABEL_VIOLATION`.
- **Settled/durable**: yes — work-order + field + hygiene state persisted; invariants check machine/hygiene references.
- **Repeatable/economical**: static only.

## Stage verdict

**Functional (static)**, with the low-severity `transport_machine` exposure gap.

## Findings

- **`transport_machine` capability has no public create tool (Low)**.

