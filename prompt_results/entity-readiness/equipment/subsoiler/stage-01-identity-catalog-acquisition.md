# Stage 1 — Identity, catalog and acquisition

Verdict: **Partially functional.** Catalog identity and acquisition cash/lead are correct and source-verified; the lease path never persists a return, so a leased subsoiler becomes a free permanent-use asset.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Exactly one catalog entry, id `subsoiler`, name "Subsoiler", kind `tillage`, tier `T1`, mount `tractor`, `required_power_hp: 150`, `working_width_m: 3`, 900000/472500/20250 cents, `lead_time_days: 7`, `fuel_capacity_l: null`, capabilities `["till"]` | `src/farmbench/catalog/data/equipment.json:355-381` | source-verified |
| Duplicate IDs rejected; `till` in `EQUIPMENT_OPERATIONS`; tractor-mounted implement must have compatible tractor | `catalog/equipment.ts#parseEquipmentCatalog:164`, `#validateMachine:200`, `#assertNoOrphanImplements:224`, `#EQUIPMENT_OPERATIONS:8` | source-verified |
| Used purchase condition 58, 2000 hours, lead 0; new lead from catalog (7 d) | `tools/registry/machinery.ts#buyMachine invoke:333-355, 430-461` | source-verified |
| Cash debited once: equipment debit/cash credit via `applyEffects`, then `buyMachine({cashAlreadyPosted:true})` | `tools/registry/machinery.ts:463-483`; `engine/equipment-acquisition.ts#buyMachine:17-44` | source-verified |
| Lease 20250/mo, first month now + 11 scheduled, 7-day lead, `leaseMachineCostCents` | `tools/registry/machinery.ts#lease_machine invoke:683-837`; `equipment-acquisition.ts#leaseMachineCostCents:71` | source-verified |
| Lease expiry returned only in result `data`, never stamped on machine; no return handler; sale/auction guard on `machine.leased` never true | `tools/registry/machinery.ts:820-836`; `state/land-state.ts#MachineState.leased:38`; `tools/registry/machinery-auction.ts:44-50`; `tools/registry/machinery.ts:511-631` | source-verified (SUB-06) |

## Full trace

- **Public tool/action + schema.** `buy_machine` (`domain: machinery`, `action: buy`, `phase: M/A/E`, `tools/registry/machinery.ts:309-314`), `lease_machine` (`:683-688`). Schemas are generated fallbacks from `tools/input-schema-fallbacks.json` (`buy_machine` admits `equipmentId/equipment_id`, `machineId`, `used`, `financed`, `options`; `lease_machine` admits `equipmentId`, `machineId`, `options`). No hand-written closed schema. Registry uniqueness asserted at `tools/registry.ts#TOOL_BY_NAME:432-441`; provider view via `#providerVisibleTools:520`, `#exportToolSchemas:586`.
- **Registration/availability predicate.** Single `machineryToolEntries` array (`tools/registry/machinery.ts:180`), no `available` predicate on buy/lease; phase gate `isToolAvailableInPhase` via `availableToolsForState` (`tools/registry.ts:498-517`). No placeholder/shadow registration; no second `till` registration.
- **Handler.** `buy_machine` resolves the catalog row, rejects unknown/duplicate id, validates factory options, computes `costCents` and `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)`, checks `costCents > cash` (or loan limit), posts and calls `buyMachine`. `lease_machine` computes `monthlyCents`, schedules months 2–12 at 30-day intervals, posts month 1, appends a machine with zero value basis.
- **Engine mutation.** `equipment-acquisition.ts#buyMachine:17` appends `MachineState` and (unless already posted) debits cash; `#sellMachine:47`; `#leaseMachineCostCents:71`. `machinery.ts#equipmentLeadTimeDays:348`, `#dayOrdinal:368`, `#machineAvailableOrdinal:379`, `#machineDelivered:390` implement the 7-day activation.
- **Scheduler/Night caller.** `engine/machinery-system.ts#createMachinerySystem:144` → night `applyDeliveryNotices` (`:312-314`) publishes arrival; `machineDelivered` is enforced at activation (`registry-work-order-activation.ts:131-140`) and auto-dispatch (`scheduler/machine-capability.ts:93-103`). No lease-return night system exists (SUB-06).
- **Persisted state + invariants.** `MachineState` (`state/land-state.ts:28-70`) with `resaleValueCents`, `fullConditionValueCents`, `availableYearIndex/availableDay`; invariants check unique machine ids (`state/invariants.ts:795`), unique bound machine (`:842`), non-negative integer resale/purchase (`:895-905`), ledger cash = `finance.cashCents`.
- **Observation/alert.** `get_machinery_status` (`tools/registry/machinery.ts:184-304`) exposes `delivered`, `availableDay`, `condition`, `resaleValueCents`, `saleQuoteCents`; `buildObservation`/`noticeEnablingTool` cover delivery notices.
- **Ledger/NAV settlement.** Purchase posts `equipment` debit / `cash` credit once; NAV counts `machine.resaleValueCents` (`engine/scoring.ts#computeNav:461`). Lease first month posts `rent` debit / `cash` credit; months 2–12 settle in `finance/obligations-night.ts#machineryLeaseNight:334`.

## Gates (7)

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | One `buy_machine`/`lease_machine` each; schema admits catalog args. |
| Reachable | Pass | Cash gate only; no hidden prerequisite for T1 subsoiler. |
| Executed | Pass | Ledger-aware single debit; 7-day delivery stamp. |
| Effective | Partial | Asset/cash real; lease `leased`/expiry never persisted (SUB-06). |
| Observable+recoverable | Pass | Status tool shows delivery/condition/value. |
| Settled+durable | Pass | Ledger/invariants hold; NAV includes machine. |
| Repeatable+economical | Partial | Second purchase needs new machine id; lease economics truncated by no return. |

## Findings

SUB-06 (High) — lease never returns / sale guards dead. See `findings-and-fixes.md`.
