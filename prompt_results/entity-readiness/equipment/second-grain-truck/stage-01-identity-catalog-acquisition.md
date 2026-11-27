# Stage 1 — Identity, catalog and acquisition

This stage asks whether `grain_truck_second` is a distinct, catalog-loaded machine that an agent can actually buy, lease used or new, and track independently of the first truck, with cash/NAV posting once.

## Evidence matrix

| Claim | Evidence class | Source symbol | Gate | Verdict |
|---|---|---|---|---|
| Distinct ID `grain_truck_second`, name "Second grain truck", truck/T1/self-propelled, 25 t payload, `haul`/`unload_grain`/`transport_machine`, 0.35 L/km, 7-day lead, 300 L tank, prices 4,500,000 / 2,362,500 / 101,250 | committed-artifact | `src/farmbench/catalog/data/equipment.json:275-300` | Exposed | Pass |
| First truck is a separate ID `grain_truck_25t` with different prices (4,000,000 / 2,100,000 / 90,000) | committed-artifact | `equipment.json:248-273` | Exposed | Pass |
| `EQUIPMENT_OPERATIONS` includes `unload_grain`, `haul`, `transport_machine` | source-verified | `catalog/equipment.ts:8-29` (`:18`, `:26`, `:27`) | Exposed | Pass |
| `parseEquipmentCatalog` loads every machine, rejects duplicate IDs, calls `validateMachine` per row | source-verified | `catalog/equipment.ts:164-197`, `:170-177` | Exposed / Executed | Pass |
| `validateMachine` admits the truck (checks only header mount/crop scope and tractor power) | source-verified | `catalog/equipment.ts:200-221` | Exposed | Pass |
| No TypeScript symbol references the ID; reached only via `equipmentId` lookup in handlers | source-verified | workspace search for `grain_truck_second` → `equipment.json:275` only | Reachable | Pass (generic path) |
| `buy_machine` resolves catalog by `equipmentId`; prices, used flag, options, financing, lead time all state/catalog-derived | source-verified | `tools/registry/machinery.ts:315-505` (`:318-320`, `:352-355`, `:430-462`) | Reachable / Effective | Pass |
| Used unit minted at condition 58, 2,000 engine hours, `fullConditionValueCents = used_price`, resale scaled by 58/100 | source-verified | `machinery.ts:434-445`; `engine/machinery.ts:335 USED_MACHINE_CONDITION=58` | Effective | Pass |
| 7-day lead via `equipmentLeadTimeDays(equipment)` reads catalog `lead_time_days`; arrival ordinal computed from clock | source-verified | `engine/machinery.ts:348-365`; `machinery.ts:355`, `:425-429`, `:453-461` | Effective | Pass |
| Lease: 101,250¢/month, first month cash, months 2-12 scheduled, 12-month total via `leaseMachineCostCents` | source-verified | `machinery.ts:681-840` (`:705-725`, `:741-779`, `:823`) | Effective | Pass |
| `get_machinery_status` maps all machines, so the second unit is tracked by its own `machineId` with independent condition/hours/values | source-verified | `machinery.ts:239-300` | Observable | Pass |
| Cash and asset post once: ledger `equipment`/`cash` posting, then `buyMachine(..., cashAlreadyPosted: true)` | source-verified | `machinery.ts:463-483`; `engine/equipment-acquisition.ts:17-44` | Settled | Pass |
| Catalog has no `starting_fleet` row for the second truck (must be acquired; not invented by a notice) | committed-artifact | `equipment.json` `starting_fleet` (second truck absent; first truck at condition 60/6500 h/2,200,000¢) | Settled | Pass |

## Full trace

**Public tool / action and exact schema.** `buy_machine` (`domain: machinery`, `action: buy`, `phase: M/A/E`) at `tools/registry/machinery.ts:307-507`. Provider schema is generated (`registry.ts:392-397`) from `fallbackArgKeysFor('buy_machine')`; keys recorded in `tools/input-schema-fallbacks.json#tools.buy_machine` include `equipmentId`/`equipment_id`, `used`, `financed`, `machineId`/`machine_id`, `operator`-family, plus `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422-571`). `lease_machine` (`:681-840`) uses the same catalog-id pattern. `get_machinery_status` (`phase: '*'`, `:182-305`) takes no required arguments.

**Registration / availability predicate.** `machineryToolEntries` (`machinery.ts:180`) is spread once into `TOOL_REGISTRY` (`tools/registry.ts:380-429`); `TOOL_BY_NAME` construction throws on duplicates (`:432-441`). A workspace search found exactly one `name: 'buy_machine'` / `'lease_machine'` / `'get_machinery_status'` registration. None declares `available`/`prerequisite`, so `availableToolsForState` (`registry.ts:498-517`) offers them in M/A/E by phase only; real gates (cash, catalog presence, duplicate ID) live in the handler. `providerVisibleTools` (`:520-522`) exposes them; no placeholder.

**Handler.** `buy_machine.invoke` (`:315-505`): string arg `equipmentId` → catalog lookup; missing catalog → `CATALOG_UNAVAILABLE`, unknown ID → `UNKNOWN_EQUIPMENT`; `used === true` requires a non-null `used_price_cents` else `USED_UNAVAILABLE`; `parseAcquisitionOptions` (`:136-166`) validates option ids; `costCents = (used ? used_price : purchase_price) + options.priceCents`; `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)`; caller may supply `machineId` but duplicates are refused (`DUPLICATE_MACHINE`, `:359-363`); financing uses catalog `equipment_loan` product with `LOAN_LIMIT_EXCEEDED`; cash check at `:418-424`. The minted `MachineState` (`:430-462`) stamps `equipmentId`, `purchaseCostCents`, condition, engine hours, `fullConditionValueCents`, `resaleValueCents`, lead-time/arrival fields.

**Engine mutation.** `applyEffects` posts the equipment debit / cash credit (`:463-480`), then `buyMachine` (`:481`) appends the machine and records purchase basis (`engine/equipment-acquisition.ts:29-43` → `engine/tax.ts#recordPurchaseBasis`). `withCovenantCapex` (`:485`) records covenant capex. `lease_machine` posts a rent/cash entry for month 1 (`:741-758`), appends 11 `lease_payment` scheduled items (`:762-779`), and appends a machine with `resaleValueCents: 0`, `fullConditionValueCents: 0` (`:785-811`).

**Scheduler / Night caller.** `engine/machinery-system.ts:301-309` runs scheduled maintenance, odometer, lay-up and cold exposure at night; `applyDeliveryNotices` (`:312-314`) announces arrivals. Capacity sees the delivered truck through `engine/scheduler/capacity.ts#isTruckMachine` (`:56-68`) once `machineDelivered` passes (`engine/machinery.ts:390-398`).

**Persisted state + invariants.** Machine record fields (`engine/state/land-state.ts:MachineState`, incl. the module augmentation in `engine/machinery.ts:45-55`). `assertStateInvariants` checks unique machine IDs (`engine/state/invariants.ts:794-797`), unique bound machines (`:842`), and non-negative safe-integer `resaleValueCents`/`purchaseCostCents` per machine (`:896-903`).

**Observation / alert.** `get_machinery_status` returns per-machine `condition`, `engineHours`, `delivered`, `availableDay`, `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `estimatedAgeYears`, fuel/cold/lay-up fields (`machinery.ts:239-300`). `buildObservation` exposes machinery readiness and resale quotes (`engine/observe.ts:1433-1450`, `:1222-1235`).

**Ledger / NAV settlement.** `postLedgerEntry` for purchase/lease; `engine/ledger.ts#accountBalanceCents` recomputes cash; `engine/scoring.ts:461-462` sums each machine's `resaleValueCents` into the machinery NAV bucket. A used unit's value basis is the catalog used price scaled once by condition 58, then depreciation through `realisticResaleValueCents` (`engine/machinery.ts:305-315`).

## Gate assessment

- **Exposed — pass.** One registration per tool; correct domain/phase; provider-visible; generated schema admits the catalog id and used/financed flags. (Option arguments are missing from the provider schema — see F-SGT-08, Low.)
- **Reachable — pass.** No hidden opening-state prerequisite; cash and catalog presence are disclosed through rejection codes.
- **Executed — pass (source-verified).** Handlers mutate state synchronously; no runtime probe performed.
- **Effective — pass.** Prices, condition, hours, lead time and value are all catalog/state-derived; caller cannot set a price.
- **Observable and recoverable — pass.** Status tool and rejection codes (`UNKNOWN_EQUIPMENT`, `USED_UNAVAILABLE`, `DUPLICATE_MACHINE`, `INSUFFICIENT_CASH`, `LOAN_LIMIT_EXCEEDED`) name the next action.
- **Settled and durable — pass.** Single ledger posting + single asset append; invariants include the new machine; scoring includes it.
- **Repeatable and economical — partial.** A second purchase with a distinct `machineId` works by construction; economic viability is stage 12 and is not established.

Evidence class for the stage: **source-verified** + **committed-artifact**; runtime **not re-probed**.
