# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional.** Catalog identity, prices, lead time and the purchase/lease handlers are real and cash-accurate; the lease never returns the asset (TM-04) and specialist-domain usability of the wagon is not tied to a feed loop (TM-01).

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Exactly one `tmr_mixer` entry | One row in the 32-machine catalog; `parseEquipmentCatalog` rejects duplicate machine IDs | `src/farmbench/catalog/data/equipment.json:800`, `src/farmbench/catalog/equipment.ts:164-197,172-175` | source-verified |
| Display name / kind / tier | `"name": "TMR mixer wagon"`, `kind: specialist`, `tier: T1`, `mount: tractor` | `src/farmbench/catalog/data/equipment.json:800-823` | source-verified |
| `construct` in `EQUIPMENT_OPERATIONS` | Operation is in the closed union and coverage is asserted | `src/farmbench/catalog/equipment.ts:8-29,245-266` | source-verified |
| Prices 3,500,000 / 1,800,000 / 78,000 | New / used / monthly lease cents on the row | `src/farmbench/catalog/data/equipment.json:800-823` | source-verified |
| 7-day lead | `lead_time_days: 7`; `equipmentLeadTimeDays` honours it before kind/tier fallback | `src/farmbench/catalog/data/equipment.json:820`, `src/farmbench/engine/machinery.ts:348-365` | source-verified |
| Used arrival condition 58 / 2,000 h | `USED_MACHINE_CONDITION = 58`; buy path stamps 2,000 h and `lastServiceEngineHours` | `src/farmbench/engine/machinery.ts:335`, `src/farmbench/tools/registry/machinery.ts:434-445` | source-verified |
| Buy debits cash once | Hand-written closed schema + `applyEffects` equipment/cash post, then `buyMachine(..., cashAlreadyPosted:true)` | `src/farmbench/tools/registry/machinery.ts:309-505,463-483`, `src/farmbench/engine/equipment-acquisition.ts:17-44` | source-verified |
| Lead-time activation date | `dayOrdinal + leadTimeDays` → `availableYearIndex`/`availableDay`; `machineDelivered` gates binding | `src/farmbench/tools/registry/machinery.ts:425-461`, `src/farmbench/engine/machinery.ts:368-398` | source-verified |
| Lease is cash flow, not free asset | First month posted now, 11 `lease_payment` rows scheduled; **no expiry removal** | `src/farmbench/tools/registry/machinery.ts:683-838,741-779`, `src/farmbench/engine/finance/obligations-night.ts:335-374` | source-verified (defect TM-04) |
| Specialist-domain gating | No tool predicate restricts `buy_machine`/`lease_machine` to a qualified operator; `availableToolsForState` filters phase/prerequisite/domain only | `src/farmbench/tools/registry.ts:498-517` | source-verified |
| Machine ID uniqueness / non-negative money | Invariant hub asserts unique machine ids and safe-integer money | `src/farmbench/engine/state/invariants.ts:795-799,896-904` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `buy_machine` (`domain: machinery`, `action: buy`, `phase: M/A/E`, `src/farmbench/tools/registry/machinery.ts:309-315`) accepts `equipmentId`, optional `used`, `financed`, `machineId`, factory `optionIds`; its provider schema is generated from the closed fallback key set (`equipmentId`, `used`, `financed`, `machineId`, `optionIds`, …) in `src/farmbench/tools/input-schema-fallbacks.json` → `src/farmbench/tools/registry.ts:243-255,392-427`. `lease_machine` is the parallel 12-month tool (`src/farmbench/tools/registry/machinery.ts:683-688`).
- **Registration / availability predicate.** Both are single registry entries (`src/farmbench/tools/registry/machinery.ts:180`); `TOOL_REGISTRY` asserts unique names (`src/farmbench/tools/registry.ts:431-441`); `availableToolsForState` applies phase and optional `available`/`prerequisite` predicates (`registry.ts:498-517`). No placeholder/shadow entry for either name.
- **Handler.** `buy_machine` resolves the catalog row, validates options, checks cash/loan limits, computes `availableOrdinal`, posts a balanced `equipment`/`cash` effect and calls `buyMachine` with `cashAlreadyPosted`. `lease_machine` posts `rent`/`cash` for month 1, appends 11 `lease_payment` scheduled items, and inserts a machine with `resaleValueCents: 0`/`fullConditionValueCents: 0`.
- **Engine mutation.** `buyMachine` appends to `state.machinery.machines`, debits `finance.cashCents` only when not already posted, and records purchase basis (`equipment-acquisition.ts:17-44,29-43`).
- **Scheduler / Night caller.** `machineryLeaseNight` (`src/farmbench/engine/finance/obligations-night.ts:335-374`) posts due lease rent and removes the schedule row; it does not remove the machine. `createMachinerySystem` publishes an `EQUIPMENT_ACQUISITION` notice (`src/farmbench/engine/machinery-system.ts:354-371`).
- **Persisted state + invariants.** Machine record fields (`machineId`, `equipmentId`, `condition`, `engineHours`, `availableYearIndex/Day`, `resaleValueCents`) live in `src/farmbench/engine/state/land-state.ts:34-79`; the hub asserts unique ids and bound machine/operator invariants (`src/farmbench/engine/state/invariants.ts:795-799,842,460-467`).
- **Observation / alert.** `get_machinery_status` reports condition, delivered flag, available day, resale/book/sale quote and full-condition basis (`src/farmbench/tools/registry/machinery.ts:184-303`); `buildObservation` carries machine readiness (`src/farmbench/engine/observe.ts:1433-1447`).
- **Ledger / NAV settlement.** Purchase posts `equipment` debit / `cash` credit; `scoreFarmRun` folds `resaleValueCents` into machinery NAV (`src/farmbench/engine/scoring.ts:461-462,549,571`). Leased machines carry zero resale so only the cash rent leaves NAV.
- **Exact symbols / evidence class.** All above are **source-verified**. No dispatcher probe was run; possession of an actual delivered wagon at runtime is **not re-probed**.
