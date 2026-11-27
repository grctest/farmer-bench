# Stage 1 — Identity, catalog and acquisition

**Stage verdict:** Functional (used-unit NAV-basis caveat `SL-007`). All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `skid_loader`, "Skid loader", `kind: loader`, `tier: T1`, `mount: self_propelled`, `fuel_l_per_hour: 5`, `fuel_capacity_l: 70`, `purchase 3,000,000¢`, `used 1,575,000¢`, `lease 67,500¢/mo`, `capabilities: ["construct"]`, `lead_time_days: 0` | `catalog/data/equipment.json:410-435` | source-verified | Exposed | Pass — all catalog literals match the prompt exactly |
| Catalog loads once and validates; operation graph covered | `catalog/equipment.ts#parseEquipmentCatalog:164-197`, `#validateMachine:200-221`, `#assertOperationCoverage:245-266`, `#loadEquipmentCatalog:156-161` | source-verified | Exposed | Pass — duplicate-id rejection `:172-175`; `construct` present in `EQUIPMENT_OPERATIONS:8-29`; T1 accepted (header/power rules `:201-220` do not fire for a self-propelled loader) |
| `get_machinery_status` discloses condition, hours, service, fuel, attachment, resale | `tools/registry/machinery.ts#get_machinery_status:184-305` (`condition:242`, `engineHours:243`, `hoursUntilService:245-246`, `grounded:248`, `resaleValueCents:291`, `fullConditionValueCents:292`, `saleQuoteCents:294`, `attachmentId:289`, `fuelTankL:260`) | source-verified | Observable | Pass |
| `buy_machine` charges catalog prices, mints used at 58 / 2000 h, 0-day lead | `tools/registry/machinery.ts#buy_machine:309-506` (cost `:352-355`, mint `:430-462`); `engine/machinery.ts#USED_MACHINE_CONDITION:335`, `#equipmentLeadTimeDays:348-365` | source-verified | Executed / Effective | Pass — no caller condition/hours/price; `machineId` caller-supplied but uniqueness checked `:359-362` |
| `lease_machine` 67,500¢/mo, month 1 now + 11 scheduled | `tools/registry/machinery.ts#lease_machine:683-840` (`:705-725`, `:741-779`); `engine/equipment-acquisition.ts#leaseMachineCostCents:71-76` | source-verified | Settled | Pass — recurring `lease_payment` items; see `SL-005` for missing `leased` stamp |
| Cash, inventory/NAV post once | `engine/equipment-acquisition.ts#buyMachine:17-44` (`cashAlreadyPosted` `:24,34-39`), `#sellMachine:47-68`; `engine/effects.ts#applyEffects`; `engine/ledger.ts#postLedgerEntry` | source-verified | Settled | Pass — one `equipment` debit / `cash` credit posting; `finance.cashCents` recomputed from ledger |
| Machine state covered by invariants and scoring | `engine/state/invariants.ts:795,842,896-902`; `engine/scoring.ts#computeDetailedNav:461-462` | source-verified | Durable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `get_machinery_status` (`domain: machinery`, `action: status`, `phase: '*'`, generated closed schema; `tools/input-schema-fallbacks.json#get_machinery_status`); `buy_machine` (`action: buy`, `phase: M/A/E`, generated schema admits `equipmentId`/`equipment_id`, `used`, `financed`, `machineId`/`machine_id`, `options`/`optionIds`/`option_ids` — `input-schema-fallbacks.json#buy_machine`); `lease_machine` (`action: lease`, same phase; schema `#lease_machine`). Dispatch validation `runner/tool-validation.ts#validateToolArgs`; alias normalization `tools/registry-types.ts#normalizeToolArgKeys` applied at `runner/dispatcher.ts:1387`.
- **Registration / availability:** exactly one entry each in `TOOL_REGISTRY` (`tools/registry.ts:380-429`; name uniqueness asserted `:432-441`); `providerVisibleTools:520-522` includes them (no placeholder); `availableToolsForState:498-517` applies no machinery-specific predicate — reachable in M/A/E when cash is sufficient.
- **Handler:** `buy_machine` resolves catalog by `equipmentId` (`UNKNOWN_EQUIPMENT`/`CATALOG_UNAVAILABLE` rejections), enforces cash `:418-424`, posts ledger `:463-480`; `lease_machine` mirrors with `LEASE_UNAVAILABLE`.
- **Engine mutation:** `buyMachine` (equipment-acquisition.ts:17-44) appends the machine and records purchase basis (`engine/tax.ts#recordPurchaseBasis`); machine record minted at machinery.ts registry `:430-462`; lease machine at `:785-811`.
- **Scheduler / Night caller:** acquisition is synchronous; 0-day lead means `machineDelivered` is true immediately (`engine/machinery.ts#machineDelivered:389-398`); lease payments settle at Night via `engine/finance/obligations-night.ts#machineryLeaseNight`.
- **Persisted state + invariants:** `state.machinery.machines`, `state.finance.cashCents`, `state.scheduled` (leases), ledger postings; checked by `assertStateInvariants` hub (unique machine ids `:795`, non-negative money `:896-906`).
- **Observation / alert:** status read above; `EQUIPMENT_ACQUISITION` notice in machinery-system.ts:354-372; `MACHINE_DELIVERED` notice for lead-time arrivals (`:843-860`, not triggered for this 0-day unit).
- **Ledger / NAV settlement:** `equipment` debit / `cash` credit on buy; `rent` debit / `cash` credit on lease; machinery resale folded into `scoreFarmRun` via `engine/scoring.ts:461-462`.
- **Callers / rollback / duplicates / units / persistence:** rejection paths return unchanged `state`; ID uniqueness enforced; prices integers from catalog, not caller; 0-day lead has no `availableDay` stamp, so it survives the next tick as delivered (`machineDelivered` returns true when stamps absent). Runtime re-probe not performed.

## Finding references

- `SL-007` — used-unit resale minted with simple condition scaling, skipping `realisticResaleValueCents` (Medium).
- `SL-005` — lease path does not stamp `leased: true` (High; stage 10).
