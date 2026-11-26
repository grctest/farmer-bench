# Stage 1 — Identity, catalog and discovery

**Stage verdict:** Functional. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Exactly one `row_hoe` entry with the required literals | `src/farmbench/catalog/data/equipment.json:599-624`; `catalog/equipment.ts#MachineSchema:87-125` | `source-verified` | Exposed | Pass — id `row_hoe`, name `Row hoe`, kind `weeder`, tier `T1`, mount `tractor`, `required_power_hp 75`, `working_width_m 6.1`, `purchase_price_cents 400000`, `used_price_cents 210000`, `lease_cents_per_month 9000`, `lead_time_days 0`, `capabilities: ['weed']`, `fuel_capacity_l null` |
| Distinct from `mechanical_weeder`, not an alias | `catalog/data/equipment.json:572-598` vs `:599-624` | `source-verified` | Exposed | Pass — same 75 hp/6.1 m/weed shape but 900000/472500/20250¢; separate ids and prices |
| Loader rejects duplicate IDs and validates operation graph | `catalog/equipment.ts#parseEquipmentCatalog:164-197` (dup at `:170-176`), `#validateMachine:200-221`, `#assertNoOrphanImplements:224-242`, `#assertOperationCoverage:245-266` | `source-verified` | Exposed | Pass — `row_hoe` is tractor-mounted with a ≥75 hp tractor present in the catalog (`utility_tractor_75`, 75 hp) |
| `weed` is a real operation | `catalog/equipment.ts#EQUIPMENT_OPERATIONS:8-29` (`weed` at `:13`); `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16-42` (`weed` at `:21`) | `source-verified` | Exposed | Pass — catalog operation and work-order operation both include `weed` |
| Machine tools are provider-visible, single registration | `tools/registry/machinery.ts#machineryToolEntries:180`; `tools/registry.ts#TOOL_REGISTRY:380-429`, uniqueness `:432-441`, `providerVisibleTools:520-522`, `exportToolSchemas:586-615` | `source-verified` | Exposed | Pass — one `buy_machine`/`lease_machine`/`get_machinery_status` entry each; no placeholder; no duplicate name |
| Price triplet consumed as price/residual/lease | `tools/registry/machinery.ts#buy_machine:352-355,430-462`, `#lease_machine:705-725,785-836`; `engine/machinery.ts#fullConditionValueCents:256-263`, `#resaleValueAtCondition:266-278` | `source-verified` | Effective | Pass — 400000¢ debit, 210000¢ used basis, 9000¢/month; but used residual uses simple condition math (`RH-009`) |
| Discovery/readout reachable in every phase | `tools/registry/machinery.ts#get_machinery_status:184-305` (`phase: '*'`) | `source-verified` | Reachable / Observable | Pass — exposes condition, hours, grounded, service hours, resale and sale quote; cold-start fallback inverted (`RH-007`) |

## Full end-to-end trace

- **Public tool / exact schema:** `get_machinery_status` (`action: status`, `phase: '*'`, generated closed schema from `tools/input-schema-fallbacks.json#get_machinery_status`); `buy_machine` (`action: buy`, `phase: M/A/E`, generated schema admits `equipmentId`/`equipment_id`, `machineId`/`machine_id`, `used`, `financed` but **not** `options` — `RH-014`); `lease_machine` (`action: lease`, same phase, same omission). Validation `runner/tool-validation.ts#validateToolArgs:39-71`; alias mirroring `tools/registry-types.ts#normalizeToolArgKeys:276-282` at handler call `runner/dispatcher.ts:1384-1389`.
- **Registration / availability:** `TOOL_REGISTRY` assembled once (`tools/registry.ts:380-429`), name uniqueness asserted at `:432-441`; `providerVisibleTools:520-522` includes all three (no `placeholder`); `availableToolsForState:498-517` applies no machinery availability predicate, so they are reachable in M/A/E.
- **Handler:** catalog lookup by `equipmentId` at `tools/registry/machinery.ts:317-330` (buy) and `:691-704` (lease); used listing guard `:333-341`; option parse `:344-351`.
- **Engine mutation:** `engine/equipment-acquisition.ts#buyMachine:17-44` appends one machine and records purchase basis; machine record minted at `tools/registry/machinery.ts:430-462`.
- **Scheduler / Night caller:** acquisition is a synchronous tool mutation; `engine/machinery.ts#machineDelivered:389-398` returns true for 0-day lead; `engine/machinery-system.ts#applyDeliveryNotices:843-860` would only emit for lead-time kit.
- **Persisted state + invariants:** `state.machinery.machines`, `state.finance.cashCents`; `engine/state/invariants.ts#assertUniqueIds:790-844` enforces unique machine IDs (`:795`) at every tick (`engine/tick.ts#runTick:103`) and at persisted reads (`engine/facade.ts:187,247,309`).
- **Observation / alert:** `get_machinery_status` fields `condition:239-243`, `engineHours:243`, `grounded:248`, `resaleValueCents:291`, `saleQuoteCents:294`, `conditionAtResaleCents:296-299`; inverted cold-start at `:279-281` (`RH-007`).
- **Ledger / NAV settlement:** `equipment` debit / `cash` credit posted at `tools/registry/machinery.ts:463-483`; `engine/scoring.ts:461-462` sums `machine.resaleValueCents` into the machinery NAV bucket.
- **Exact source symbols / evidence class:** all `source-verified`; catalog literals are current committed data, not a runtime success claim.

## Finding references

- `RH-007` — inverted cold-start status fallback (High).
- `RH-009` — used-machine resale minted with simple condition math (Medium).
- `RH-014` — `options` omitted from buy/lease provider schema (Low).
