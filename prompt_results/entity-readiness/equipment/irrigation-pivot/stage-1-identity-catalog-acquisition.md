# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional.** Catalog identity and the new-only 12,000,000¢ / 28-day acquisition path are fully live; the advertised "installed per field" identity is not represented in state or exposed by `get_machinery_status` [S].

## Evidence matrix

| Claim | Evidence class | Source / symbol | Result |
|---|---|---|---|
| `irrigation_pivot` loads once, name/tier/capabilities match | source-verified | `src/farmbench/catalog/data/equipment.json:437-462`; `catalog/equipment.ts#parseEquipmentCatalog` (`:164-197`) duplicate-id guard | Pass |
| `irrigate_run`, `winterise_irrigation` are in `EQUIPMENT_OPERATIONS` | source-verified | `catalog/equipment.ts#EQUIPMENT_OPERATIONS` (`:8-29`) | Pass |
| `validateMachine` admits the pivot | source-verified | `catalog/equipment.ts#validateMachine` (`:200-221`) — no rule rejects `kind:'irrigation'`, `fuel_* null` | Pass |
| `assertOperationCoverage` sees both operations | source-verified | `catalog/equipment.ts#assertOperationCoverage` (`:245-266`); `mount:'self_propelled'` puts both in `direct` | Pass |
| 12,000,000¢ new price, 28-day lead | source-verified | `equipment.json:451,460`; `engine/machinery.ts#equipmentLeadTimeDays` (`:348-365`) returns catalog value | Pass |
| Used purchase refused `USED_UNAVAILABLE` | source-verified | `tools/registry/machinery.ts#buy_machine` (`:333-341`) — `used_price_cents: null` | Pass |
| Lease refused `LEASE_UNAVAILABLE` | source-verified | `tools/registry/machinery.ts#lease_machine` (`:705-712`) — `lease_cents_per_month: null` | Pass |
| Lead delays binding | source-verified | `machinery.ts` buy path (`:425-461`) stamps `availableYearIndex/Day`; `engine/machinery.ts#machineDelivered` (`:390-398`); `tools/registry-work-order-activation.ts` (`:131-141`) | Pass |
| Cash/asset post once | source-verified | `buy_machine` (`:463-485`) `applyEffects` equipment/cash + `equipment-acquisition.ts#buyMachine` (`:17-44`, `cashAlreadyPosted:true`) | Pass |
| `get_machinery_status` shows installed field | source-verified | `tools/registry/machinery.ts:239-300` — no field key; `engine/state/land-state.ts#MachineState` (`:28-81`) has no `fieldId`/`installedField` | **Fail (IP-03)** |

## Full trace

- **Public tool/action + schema.** `buy_machine` (`domain:'machinery'`, `action:'buy'`, `phase:'M/A/E'`, order 44, `tools/registry/machinery.ts:307-315`); provider schema `input-schema-fallbacks.json#tools.buy_machine` admits `equipmentId`/`equipment_id`, `used`, `financed`, `machineId`/`machine_id`, option keys via `configure_machine`'s table and `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts#fallbackArgKeysFor:574-590`). `lease_machine` (`:683-689`) schema `#tools.lease_machine`. `get_machinery_status` (`:184-189`, phase `*`) schema `#tools.get_machinery_status`.
- **Registration/availability.** `machineryToolEntries` (`tools/registry/machinery.ts:180`) spread once into `TOOL_REGISTRY` (`tools/registry.ts:169,380-429`); `TOOL_BY_NAME` throws on duplicate names (`:432-441`); `providerVisibleTools` (`:520-522`) keeps all three; `availableToolsForState` (`:498-517`) admits them by phase with no state predicate. No placeholder/shadow registration [S].
- **Handler.** `buy_machine`: catalog lookup (`:318-330`), used guard (`:333-341`), options (`:344-354`), financed branch (`:364-417`), cash check (`:418-424`), machine mint (`:430-462`), ledger (`:463-480`), `buyMachine` (`:481-485`). `lease_machine` mirror (`:690-838`).
- **Engine mutation.** New machine appended to `state.machinery.machines`; `condition:100`, `engineHours:0`, `fullConditionValueCents = 12,000,000`, `resaleValueCents = 12,000,000`; `availableYearIndex/Day = order + 28 days`. `recordPurchaseBasis` (`engine/tax.ts`) records cost basis.
- **Scheduler/Night caller.** None at acquisition; delivery is a state predicate (`machineDelivered`) consulted at work-order activation (`registry-work-order-activation.ts:131-141`), not a Night mutation.
- **Persisted state + invariants.** `MachineState` fields at `land-state.ts:28-81`; `assertStateInvariants` (`engine/state/invariants.ts:795-803,896-903`) checks unique machine ids and non-negative money. No field-install invariant exists.
- **Observation/alert.** `get_machinery_status` returns `equipmentId`, `condition`, `delivered`, `availableDay`, `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents` (`machinery.ts:239-300`) — but no installed field. `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE` are registered result codes (`tools/tool-codes.ts:417,273`).
- **Ledger/NAV settlement.** `applyEffects` posts `equipment` debit / `cash` credit once; `scoreFarmRun` sums `machine.resaleValueCents` into NAV (`engine/scoring.ts:461-462`) with a 0.75 forced-liquidation machinery haircut (`:658`).
- **Exact source symbols.** `catalog/data/equipment.json:437-462`; `catalog/equipment.ts#parseEquipmentCatalog#validateMachine#EQUIPMENT_OPERATIONS`; `tools/registry/machinery.ts#machineryToolEntries#buy_machine#lease_machine#get_machinery_status`; `engine/machinery.ts#equipmentLeadTimeDays#machineDelivered`; `engine/equipment-acquisition.ts#buyMachine#leaseMachineCostCents`; `engine/state/land-state.ts#MachineState`.

## Gate assessment

Exposed Pass · Reachable Pass (requires cash ≥ 12,000,000¢) · Executed Pass · Effective **Partial** (asset is generic; no field identity) · Observable **Partial** · Settled Pass · Repeatable Pass (id uniqueness via `nextMachineId`, `machinery.ts:82-90`).

## Finding links

`IP-03` (no installed-field binding), `IP-01` (capabilities unconsumed), `IP-09` (economic viability). All **source-verified**; no runtime probe.
