# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional.** The catalog identity, prices, lead time, used condition and cash posting are source-verified; the advertised T2 qualification gate does not exist in live source, and a lease never returns the machine.

## Evidence matrix

| Claim / gate | Evidence (exact symbol, file:line) | Class | Result |
|---|---|---|---|
| Exposed — one `planter_16row` entry | `src/farmbench/catalog/data/equipment.json:113-138`; `parseEquipmentCatalog` duplicate check `src/farmbench/catalog/equipment.ts:164-197` | source-verified | PASS |
| Kind/name/tier/operation | `equipment.json:114-117,130`; `EQUIPMENT_OPERATIONS` `catalog/equipment.ts:8-29` | source-verified | PASS (`planter`, `T2`, `plant`) |
| 6,500,000 / 3,412,500 / 146,250 | `equipment.json:127-129` | source-verified | PASS |
| 21-day lead | `equipment.json:136`; `equipmentLeadTimeDays` `engine/machinery.ts:348-365` | source-verified | PASS |
| Used = condition 58, 2000 h | `USED_MACHINE_CONDITION` `engine/machinery.ts:335`; handler `tools/registry/machinery.ts:434-445` | source-verified | PASS |
| Reachable — cash/duplicate/catalog checks | `buy_machine` handler `tools/registry/machinery.ts:315-424` | source-verified | PASS |
| T2 qualification gate | No `T2` gate symbol in `tools/`, `engine/`, `runner/`; only lead-time fallback `engine/machinery.ts:363` | source-verified | FAIL (F5) |
| Executed — one cash debit | `applyEffects` equipment/cash post `tools/registry/machinery.ts:463-480`; `buyMachine(..., {cashAlreadyPosted:true})` `:481-483`; `engine/equipment-acquisition.ts:17-44` | source-verified | PASS |
| Activation after lead | `machineDelivered` `engine/machinery.ts:390-398`, used by `scheduler/machine-capability.ts:93-104` and `engine/scheduler/capacity.ts:65,91` | source-verified | PASS |
| Lease never free/permanent | Lease handler `tools/registry/machinery.ts:705-837`; no lease return/removal; expiry only in return data `:834-835` | source-verified | FAIL (F4) |
| Settled — NAV | `scoreFarmRun` machinery sum `engine/scoring.ts:461-462,510` | source-verified | PASS |
| Durable — tick/invariants | `runTick` `engine/tick.ts:88-113`; machine id uniqueness `engine/state/invariants.ts:795,842` | source-verified | PASS |

## Full trace

- **Public tool / action + exact schema:** `buy_machine` action `buy` (`tools/registry/machinery.ts:309-315`), `lease_machine` action `lease` (`:691-699`), `sell_machine` (`:511-516`). Schemas are generated: `TOOL_REGISTRY` `tools/registry.ts:380-429` uses `fallbackInputSchema` `tools/registry.ts:243-256`; per-tool keys in `tools/input-schema-fallbacks.json` include `equipmentId`, `equipment_id`, `used`, `financed`, `machineId`, `machine_id` for `buy_machine`; `lease_machine` omits `options`/`optionIds`/`option_ids` though the handler reads them (F10).
- **Registration / availability predicate:** `TOOL_REGISTRY` assembles `machineryToolEntries` (`tools/registry.ts:169`); duplicate names throw at construction (`:432-441`); `providerVisibleTools` hides placeholders (`:520-522`); `availableToolsForState` filters phase `*`/`M,A,E` and prerequisites (`:498-517`); no tier predicate exists.
- **Handler:** `buy_machine` `tools/registry/machinery.ts:315-505`; `lease_machine` `:690-838`; `buyMachine` `engine/equipment-acquisition.ts:17-44` (marked `@intentional-unwired` but called by the tool at `:481`).
- **Engine mutation:** machine appended to `state.machinery.machines` with stamped `purchaseCostCents`, `condition`, `engineHours`, `fullConditionValueCents`, `resaleValueCents`, optional `configure.implementWeightKg`, and lead-time fields (`:430-462`); used values at `:434-445`. Lease appends a zero-basis machine (`:785-811`).
- **Scheduler / Night caller:** `machineryLeaseNight` `engine/finance/obligations-night.ts:334-383` posts months 2–12; `applyDeliveryNotices` `engine/machinery-system.ts:312-314`; delivery gate at `engine/scheduler/machine-capability.ts:93-104`.
- **Persisted state + invariants:** `MachineState` `engine/state/land-state.ts`; `assertStateInvariants` machine id uniqueness/value bounds `engine/state/invariants.ts:795,842,896-904`; `runTick` validates every tick `engine/tick.ts:88-113`.
- **Observation / alert:** `get_machinery_status` `tools/registry/machinery.ts:184-303` reports condition, hours, delivered, availableDay, resale; `buildObservation` `engine/observe.ts`.
- **Ledger / NAV settlement:** purchase posts `equipment` debit / `cash` credit once (`:463-480`); `repairMachine`/`withRecomputedResale` `engine/machinery.ts:244-298`; `scoreFarmRun` `engine/scoring.ts:461-462`.
- **Exact source symbols:** `catalog/data/equipment.json:113`; `catalog/equipment.ts#parseEquipmentCatalog:164`; `engine/equipment.ts` (n/a) → `engine/machinery.ts#equipmentLeadTimeDays:348`, `#USED_MACHINE_CONDITION:335`, `#machineDelivered:390`; `tools/registry/machinery.ts#machineryToolEntries:180`; `engine/equipment-acquisition.ts#buyMachine:17`, `#leaseMachineCostCents:71`; `engine/finance/obligations-night.ts#machineryLeaseNight:334`; `engine/scoring.ts#scoreFarmRun`.
- **Evidence class:** source-verified (catalog, handler, ledger, scoring); committed-artifact only for published price/seed context; no runtime-probed claim.
