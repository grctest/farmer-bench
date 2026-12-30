# 01 — Identity, catalog and acquisition

## Scope

`irrigation_pivot` catalog identity, `parseEquipmentCatalog` load, `EQUIPMENT_OPERATIONS`, `validateMachine`, `buy_machine` at 12,000,000¢ new with a 28-day lead, refusal of used and lease attempts with `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE`, cash/inventory/NAV posting once, and `get_machinery_status` exposing the installed field.

## Evidence matrix

| Trace element | Exact source | Evidence |
|---|---|---|
| Catalog row | `src/farmbench/catalog/data/equipment.json` lines 528–553: id `irrigation_pivot`, name `Irrigation pivot (installed per field)`, kind `irrigation`, tier `T2`, mount `self_propelled`, `fuel_l_per_hour 12`, `purchase_price_cents 12000000`, `used_price_cents null`, `lease_cents_per_month null`, capabilities `["irrigate_run","winterise_irrigation"]`, `crop_scope []`, `lead_time_days 28`, `fuel_capacity_l 100` | source-verified |
| Catalog loader | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` — validates via `EquipmentCatalogSchema`, duplicate-id check, `validateMachine`, `assertOperationCoverage` | source-verified |
| Operation enum | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` lists `irrigate_run` and `winterise_irrigation` | source-verified |
| Validator | `src/farmbench/catalog/equipment.ts#validateMachine` — no rule rejects `kind:'irrigation'`, `mount:'self_propelled'`, `power_hp:null`, `required_power_hp:null`, empty `crop_scope` | source-verified |
| Tier qualification gate | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` — T2 requires persisted `operatorQualifiedTiers` or an employed worker with `equipment_training` | source-verified |
| Buy handler | `src/farmbench/tools/registry/machinery.ts#buy_machine` (order 44; phase `M/A/E`; domain `machinery`) | source-verified |
| Used path | same handler: `used && used_price_cents == null` → `{ code: 'USED_UNAVAILABLE', data: { equipmentId } }`; state untouched | source-verified |
| Lease path | `src/farmbench/tools/registry/machinery.ts#lease_machine` (order 68): `lease_cents_per_month == null` → `{ code: 'LEASE_UNAVAILABLE' }`; state untouched | source-verified |
| Lead time | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` reads catalog 28; `buy_machine` stamps `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day`; `machineDelivered` gates until `dayOrdinal >= available` | source-verified |
| Lead horizon | `buy_machine` refuses `LEAD_TIME_EXCEEDS_HORIZON` if `today + 28 > year end`; also `liftingWindowRefusal` / `latePlantingWindowVerdict` (no crop scope here) | source-verified |
| Acquisition write | `buy_machine` → `applyEffects` posts `equipment` debit / `cash` credit → `src/farmbench/engine/equipment-acquisition.ts#buyMachine(posted, machine, costCents, {cashAlreadyPosted:true})`; `recordPurchaseBasis` records the basis | source-verified |
| Lead delay | machine is added to `state.machinery.machines` immediately but `machineDelivered(...)` is false until the arrival ordinal; `machineCapabilityVerdict` and activation refuse undelivered machines | source-verified |
| Idempotency | `equipmentOrderKey` + `programsState.applications` marker replays the original result; `nextMachineId` is persisted-issued, caller `machineId` ignored | source-verified |
| Registration / availability | `TOOL_REGISTRY` (single entry per name; `TOOL_BY_NAME` throws on duplicate); `providerVisibleTools` admits; `availableToolsForState` gates `machinery` domain (active when `state.machinery.machines.length > 0` — always true at opening) → `buy_machine` has no state predicate beyond admission | source-verified |
| Status exposure | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (order 43; phase `*`) returns `installedFieldId`, `applicationRateMmPerHour`, `calibration` rows, lead fields, `estimatedAgeYears`, `resaleValueCents`, `saleQuoteCents` | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/land-state.ts#MachineState` (`installedFieldId`, `applicationRateMmPerHour`, `leadTimeDays`, `availableYearIndex/Day`); `src/farmbench/engine/state/invariants.ts#assertMachineInstallSeam` rejects unknown installed field / negative rate | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#collectRawSums` prices each machine at `machine.resaleValueCents`; at purchase the new pivot carries `resaleValueCents: costCents` (=12,000,000) until wear recomputes | source-verified |

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass one registry entry for `buy_machine`, `lease_machine`, `get_machinery_status`; catalog row loads once; `EQUIPMENT_OPERATIONS` lists both capabilities |
| Reachable | `buy_machine` at 12,000,000¢ is reachable only if the agent has 12M cash or uses `financed: true` (dealer financing). Opening cash is 10,000,000¢ (`scenario.ts#STARTING_CASH_CENTS`), so the pivot is unaffordable outright at day 1. This is a real, actionable gate, not a defect |
| Executed | Handler validates, refuses used/lease, posts the ledger and calls `buyMachine`; `machineDelivered` blocks binding until the 28-day arrival |
| Effective | Lead delays installation; `used` and `lease` never price at zero — they are refused with specific codes |
| Observable / recoverable | `get_machinery_status` includes catalog lead time, used price null and lease price null; `LEAD_TIME_EXCEEDS_HORIZON` names `enablingTool: 'buy_machine'`; `INSUFFICIENT_CASH` names `borrow_operating_line` |
| Settled / durable | Cash settles once through the ledger; `equipment` asset basis is debited; NAV includes the machine; a repeated identical same-day order replays idempotently |
| Repeatable | A second crop-year purchase is blocked while the first pivot is owned (`duplicateEquipmentAcquisition` → `DUPLICATE_EQUIPMENT`, `enablingTool: 'sell_machine'`), and the duplicate check is persisted, not session-local |

## Notes

- `buy_machine` also charges 0.25 owner-hours through `EQUIPMENT_ACQUISITION_OWNER_HOURS`; no free acquisition.
- `lead_time_days` 28 makes an order placed after day 337 of the run un-deliverable in that year (`LEAD_TIME_EXCEEDS_HORIZON`), so early ordering is enforced.
- Factory options (`parseAcquisitionOptions`) reject unknown ids; not required for the pivot.

## Stage outcome

**Fully functional (technical)** — identity, load, validation, acquisition, lead delay and used/lease refusals are all live and caller-proof in source.

**Evidence class:** source-verified. **Runtime:** not probed.
