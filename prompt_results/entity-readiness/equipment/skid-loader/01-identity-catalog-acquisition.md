# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Fully functional** (economic NAV caveat tracked as SKL-USED-NAV in stage 10 / findings).

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| ID `skid_loader`, name "Skid loader", `kind: loader`, `tier: T1`, `mount: self_propelled` | `src/farmbench/catalog/data/equipment.json` (skid_loader row, lines 412–439) | source-verified | Pass |
| Prices 3,000,000¢ / 1,575,000¢ / 67,500¢ per month, 0-day lead, 5 L/h, 70 L tank, `construct`, ratedLoadT 1.5 | same catalog row | source-verified | Pass |
| `construct` is a legal machine operation | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (line 28) | source-verified | Pass |
| Loader admitted by schema and per-machine validation | `src/farmbench/catalog/equipment.ts#MachineSchema`, `#parseEquipmentCatalog`, `#validateMachine` (lines 88–259) | source-verified | Pass |
| One registry entry, unique name | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME` (lines 844–917) | source-verified | Pass |
| `get_machinery_status` exposes condition, hours, service, attachment, out-of-service, lay-up, cold/fuel, catalog prices and lead times | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (order 43, phase `*`, lines 634–800) | source-verified | Pass |
| `buy_machine` derives price from catalog, ignores caller price/id | `machinery.ts#machineryToolEntries` buy handler (lines 868–915, 1268–1280) | source-verified | Pass |
| Used unit minted at condition 58 / 2000 engine hours | `machinery.ts` buy handler lines 1169–1195; `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION = 58` (line 654) | source-verified | Pass |
| 0-day lead makes it immediately available | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`, `#machineAvailableOrdinal`, `#machineDelivered` (lines 668–718); buy handler line 893 | source-verified | Pass |
| Lease price from catalog via published helper | `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` (line 102); machinery.ts lease handler lines 1716–1745 | source-verified | Pass |
| Cash/inventory/NAV post once | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (line 48), `#sellMachine` (line 78); `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Pass |
| used NAV ≈ 652,500¢ vs 1,575,000¢ price | arithmetic over `resaleValueAtCondition`, `appraisalResaleCents`, `USED_MACHINE_SALE_HAIRCUT_PCT` | source-derived arithmetic | See stage 10 |

## Complete loop trace

- **Exposed.** `get_machinery_status` (order 43, phase `'*'`, domain `machinery`), `buy_machine` (order 44), `lease_machine` (order 68), `sell_machine` (order 45) are registered once by `machineryToolEntries` in `src/farmbench/tools/registry/machinery.ts`; `TOOL_REGISTRY` asserts unique names at construction (registry.ts line 912). `providerVisibleTools()` filters on `placeholder !== true && agentSafe !== false` (line 962–970); `exportToolSchemas()` emits one closed schema per admitted tool (line 1157). The `buy_machine` fallback admits `recommendationId` (`input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`), resolving COMMON-06.
- **Reachable.** `availableToolsForState(state, phase)` (registry.ts line 1054) admits by phase plus per-tool `available`/`prerequisite`; machinery tools have no livestock or external-labour gate. The opening `starting_fleet` has no `skid_loader`, so acquisition is the only entry. `machineTierAllowedFor` (equipment-acquisition.ts line 33) is permissive for T1. Cash sufficiency is checked at buy line 1146.
- **Executed.** Dispatcher `invokeToolCore` normalizes keys (`normalizeToolArgKeys`, dispatcher.ts line 1361) and validates (`validateToolArgs`, line 1362) before the handler. Buy handler resolves the catalog row, uses `equipment.purchase_price_cents` / `equipment.used_price_cents`, or `leaseMachineCostCents(baseMonthlyCents, 1)`, derives a server-side `machineId` from `nextMachineId(state)`, and echoes caller price/id keys in `ignoredArgs`. Used units are stamped `condition: USED_MACHINE_CONDITION (58)`, `engineHours: 2000`, `lastServiceEngineHours: 2000`, `resaleValueCents: realisticResaleValueCents(...)` using `fullConditionValueCents = purchase_price_cents` (3,000,000). Idempotent replay is keyed by `equipment_order:` markers (buy lines 916–954).
- **Effective.** `buyMachine` appends the machine to `state.machinery.machines` and debits cash through `applyEffects` with a balanced `equipment`/`cash` posting; `recordPurchaseBasis` stamps depreciable basis. `machineDelivered` returns true immediately for 0-day/used kit (no `availableYearIndex`/`availableDay` stamp at buy lines 1229–1237), so the loader can be bound the same tick.
- **Observable and recoverable.** `get_machinery_status` publishes condition, hours, `hoursUntilService`, odometer, `outOfService`, `laidUp`, `attachmentId`, `configure.installedOptions`, fuel/cold state, and the full catalog preview with prices/lead times. Refusals are specific: `USED_UNAVAILABLE`, `INSUFFICIENT_CASH` (`enablingTool: borrow_operating_line`), `TIER_NOT_QUALIFIED`, `DUPLICATE_MACHINE` — all return the unchanged state.
- **Settled and durable.** `postLedgerEntry` appends monotonic `POST-` ids; `buyMachine` uses `cashAlreadyPosted: true` so cash moves once. `assertStateInvariants(nextState)` runs in the dispatcher (line 1620) and again at phase boundaries; scoring reads `machine.resaleValueCents` into the `machinery` NAV bucket (`scoring.ts` line 780–781).
- **Repeatable and economical.** A second buy of the same catalog id is refused via the order marker / duplicate check; a second season starts from persisted machine state. Technical support passes; economic viability is *not* established here — see stage 10 for the used-unit NAV gap and the absence of a runtime season probe.

**Bottom line:** The catalog identity, price enforcement, used mint, 0-day availability, status exposure and once-only cash/NAV settlement are present and source-wired. The one caveat is economic (used mint NAV), not a loop blocker.
