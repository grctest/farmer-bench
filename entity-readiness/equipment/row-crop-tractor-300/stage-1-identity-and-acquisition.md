# Stage 1 — Identity, catalog and acquisition

This stage covers whether `row_crop_tractor_300` exists once in the catalog as a T3/300-hp tractor with `transport_machine`, is absent from the starting fleet, and is acquirable by buy/used/lease with enforced prices, a 21-day new lead and a used mint at condition 58 / 2000 h. Verdict: **partially functional** — acquisition and lead are source-wired; the lease ownership seam is not (F01), and new purchase needs financing at standard opening cash.

## Evidence matrix

| Claim | Evidence | Source symbol | Class | Gate | Result |
|---|---|---|---|---|---|
| One catalog row, correct identity/prices/lead/tank | `id`, `name`, `tier T3`, `power_hp 300`, `fuel_l_per_hour 26`, prices 16M/8.4M/360k, `lead_time_days 21`, `fuel_capacity_l 500`, capability `transport_machine` | `src/farmbench/catalog/data/equipment.json:59-84` | source-verified | Exposed | Pass |
| Starting fleet omits the ID | fleet lists utility_75, row_crop_150, planter, combine, header… | `src/farmbench/catalog/data/equipment.json:881-893` | source-verified | Reachable | Pass |
| Loader/parser validate and reject duplicates | `parseEquipmentCatalog` dup check; `validateMachine`; caps admit `transport_machine` | `src/farmbench/catalog/equipment.ts:164-221`, `:87-125`, `:8-29` | source-verified | Exposed | Pass |
| Status shows only owned machines | `get_machinery_status` maps `state.machinery.machines` | `src/farmbench/tools/registry/machinery.ts:180-305` | source-verified | Observable | Pass |
| Prices are catalog-derived, not caller-supplied | `buy_machine` uses `equipment.purchase_price_cents`/`used_price_cents`; `lease_machine` uses `lease_cents_per_month` | `src/farmbench/tools/registry/machinery.ts:318-355,705-725` | source-verified | Effective | Pass |
| 21-day lead delays availability | `equipmentLeadTimeDays` → available ordinal; `machineDelivered` | `src/farmbench/engine/machinery.ts:348-365,379-398`; `src/farmbench/tools/registry/machinery.ts:425-461` | source-verified | Executed | Pass |
| Used mint at 58 / 2000 h | `USED_MACHINE_CONDITION`, `engineHours: 2000` | `src/farmbench/engine/machinery.ts:335`; `src/farmbench/tools/registry/machinery.ts:434-445` | source-verified | Effective | Pass |
| Cash/inventory/NAV post once | balanced `applyEffects` + `buyMachine({cashAlreadyPosted:true})` | `src/farmbench/tools/registry/machinery.ts:463-483`; `src/farmbench/engine/equipment-acquisition.ts:17-44` | source-verified | Settled | Pass |
| Lease cannot be sold/auctioned | `machine.leased === true` gate | `src/farmbench/tools/registry/machinery-auction.ts:44-50`; `src/farmbench/tools/registry/machinery.ts:785-837` | source-verified | Effective | **Fail — F01** |

## Full trace

**Public tool/action and exact schema.** `get_machinery_status` (domain `machinery`, action `status`, phase `*`, read-only via `get_` prefix), `buy_machine` (machinery/buy, phase `M/A/E`), `lease_machine` (machinery/lease, `M/A/E`), `sell_machine` (machinery/sell, `M/A/E`) — `src/farmbench/tools/registry/machinery.ts:180-305,306-507,680-840,508-633`. Closed fallback keys from `src/farmbench/tools/input-schema-fallbacks.json` include `equipmentId`/`equipment_id`, `used`, `financed`, `machineId`/`machine_id`, `options`/`option_ids` for buy and lease; `machineId` for sell. `lay_up_machine` is the only machine tool with a hand-written schema (`machinery-logistics.ts:714-720`).

**Registration/availability predicate.** All four are single entries in `TOOL_REGISTRY` (unique-name assertion at `registry.ts:432-441`), provider-visible (`registry.ts:520-522`), exported with schema v1 (`:586-620`), and phase-filtered; no `available` predicate or prerequisite excludes them, so they appear in every interactive phase. Dispatcher rechecks phase, availability, bankruptcy and schema at `src/farmbench/runner/dispatcher.ts:1014-1135,1156-1179`.

**Handler and engine mutation.** `buy_machine` resolves catalog equipment, computes `costCents` from catalog (plus factory-option price), sets `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)`, mints condition 58/2000 h for used or 100/0 h for new, stamps `availableYearIndex/Day`, posts `equipment` debit / `cash` credit via `applyEffects`, then calls `buyMachine` with `cashAlreadyPosted: true` so the asset side is added without a second cash mutation (`machinery.ts:315-505`; `equipment-acquisition.ts:17-44`). `lease_machine` posts month-1 `rent` debit / `cash` credit and schedules 11 `lease_payment` items at 30-day intervals (`machinery.ts:689-838`; Night settlement `src/farmbench/engine/finance/obligations-night.ts:335-383`). `sell_machine` is traced in stage 10.

**Scheduler/Night caller.** Lead is a predicate, not a queued job: `machineDelivered` gates binding in `src/farmbench/engine/scheduler/machine-capability.ts:93-104`, `src/farmbench/engine/scheduler/capacity.ts:87-96`, and `src/farmbench/tools/registry-work-order-activation.ts:129-141`. Arrival is disclosed on the Night tick by `applyDeliveryNotices` (`src/farmbench/engine/machinery-system.ts:310-314,843-860`), called from `createMachinerySystem` (`:144-376`) within the canonical `machinery` slot (`src/farmbench/engine/tick.ts:26-43,80-106`).

**Persisted state and invariants.** New purchase writes `MachineState` fields `machineId`, `equipmentId`, `purchaseCostCents`, `condition`, `engineHours`, `fullConditionValueCents`, `resaleValueCents`, `leadTimeDays`, `availableYearIndex/Day` (`src/farmbench/engine/state/land-state.ts:40-81`). `assertStateInvariants` checks machine ID uniqueness, non-negative resale/purchase cost and ledger-cash equality (`src/farmbench/engine/state/invariants.ts:789-844,896-903,697-714`). No invariant cross-checks `leased` against scheduled lease payments (F01).

**Observation/alert.** `get_machinery_status` reports `equipmentId`, `condition`, `engineHours`, `delivered`, `availableDay`, `fullConditionValueCents`, `saleQuoteCents` (`machinery.ts:239-300`). A `MACHINE_DELIVERED` notice is emitted but is not mapped to an enabling tool (`observe-alerts.ts:1495-1520`) — F07. Starting-fleet omission means the tractor is invisible in status before acquisition by construction.

**Ledger/NAV settlement.** Buy: `equipment` debit 16M, `cash` credit 16M; `finance.cashCents` recomputed from ledger at `src/farmbench/engine/effects.ts:136`. Machinery NAV bucket sums `machine.resaleValueCents` (`scoring.ts:461-462`) with a 0.75 forced-liquidation haircut (`:656-686`). Financing adds a 20M-ceiling term loan at 800 bps (`machinery.ts:370-417`; `catalog/data/finance/finance.json:11-14`).

**Exact source symbols.** `src/farmbench/catalog/data/equipment.json:59-84`; `catalog/equipment.ts#parseEquipmentCatalog#validateMachine#MachineSchema#EQUIPMENT_OPERATIONS`; `tools/registry/machinery.ts#machineryToolEntries`; `engine/equipment-acquisition.ts#buyMachine`; `engine/machinery.ts#equipmentLeadTimeDays#machineDelivered#USED_MACHINE_CONDITION`; `engine/machinery-system.ts#applyDeliveryNotices`.

**Evidence class.** All source-verified; catalog rows are also committed-artifact values but were read from the live source tree. No runtime probe.

## Stage verdict

**Partially functional.** Identity, catalog load, prices, lead and used mint are source-complete. The lease path fails the sale/auction gate (F01) and the new unit is only reachable via financing under the standard opening.
