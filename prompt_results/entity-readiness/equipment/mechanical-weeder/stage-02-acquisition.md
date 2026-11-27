# Stage 2 — Acquisition: cash, lease and used condition

**Gate result: Partially functional** (source-verified). Finding MW-25-06 (Low) concerns schema parity for factory options at acquisition; the cash/lease/used mechanics themselves are wired.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| New purchase debits 900000¢ once | `buy_machine.invoke` (`tools/registry/machinery.ts:352-355` cost from catalog) and the single `applyEffects` posting `equipment` debit / `cash` credit (`machinery.ts:463-480`); `buyMachine(..., { cashAlreadyPosted: true })` (`481-483`) appends the asset without a second cash mutation (`engine/equipment-acquisition.ts#buyMachine`, 29-43) | SV |
| Double purchase refused | Caller `machineId` checked against existing ids at `machinery.ts:356-363` (`DUPLICATE_MACHINE`); generated id uses `nextSequenceNumber` (`machinery.ts#nextMachineId`, 82-90); `assertStateInvariants` enforces unique machine IDs (`invariants.ts:794-797`) | SV |
| Lease charges 20250¢ through the ledger with zero-day lead | `lease_machine.invoke` reads `lease_cents_per_month` (`machinery.ts:705-712`), posts `rent` debit / `cash` credit for month 1 (`741-758`), schedules months 2-12 (`759-779`), and totals through `leaseMachineCostCents(monthlyCents,12)` (`823`; `engine/equipment-acquisition.ts#leaseMachineCostCents`, 71-76). `equipmentLeadTimeDays` (`engine/machinery.ts#equipmentLeadTimeDays`, 348-365) returns the catalog `lead_time_days: 0`, so `delivered: true` at `machinery.ts:826`. | SV |
| Used condition 58 / 2000 h lowers price, rate and raises hazard | `used ? USED_MACHINE_CONDITION : 100`, `used ? 2000 : 0` (`machinery.ts:434-436`); `USED_MACHINE_CONDITION = 58` (`engine/machinery.ts:335`); `machineWorkRateFactor(58) = 0.86` vs 1 at ≥70 (`machinery.ts#machineWorkRateFactor`, 214-221); `breakdownHazard` condition/hours factors (`machinery.ts#breakdownHazard`, 201-211) | SV |
| Cash/asset/liability balanced in one state transition | `applyEffects` (`engine/effects.ts#applyEffects`) recomputes `finance.cashCents` from the ledger; `assertStateInvariants` checks ledger cash vs `finance.cashCents` and term loans in the hub (`invariants.ts`). Financed purchase uses `issueTermLoan` then debits cash with the purchase posting (`machinery.ts:370-417`). | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `buy_machine` action `buy`, phase `M/A/E`; schema keys (from `input-schema-fallbacks.json`) include `equipmentId`, `equipment_id`, `used`, `financed`, `machineId`, `machine_id` plus `COMMON_TOOL_ARG_KEYS`. `lease_machine` action `lease`, same phase/schema family. |
| Registration / availability predicate | `machineryToolEntries` (`tools/registry/machinery.ts:180`) → `TOOL_REGISTRY` (`registry.ts:169`); both handlers guard catalog availability (`CATALOG_UNAVAILABLE`), cash (`INSUFFICIENT_CASH`) and duplicate id. No `available` predicate hides them before ownership. |
| Handler | `buy_machine.invoke` (`machinery.ts:315-505`); `lease_machine.invoke` (`machinery.ts:689-838`). |
| Engine mutation | `buyMachine` appends the machine and stamps purchase basis; `recordPurchaseBasis` (`engine/tax.ts`); `sellMachine` is the inverse (`equipment-acquisition.ts:47-68`); lease appends a machine with `lease` fields and schedules payments. |
| Scheduler / Night caller | `machineryLeaseNight` in `engine/finance/obligations-night.ts` settles `lease_payment` items (documented in `lat.md/finance-night.md`); `applyDeliveryNotices` (`machinery-system.ts:843-860`) announces arrivals. |
| Persisted state / invariants | `machine.machineId` uniqueness, non-negative `resaleValueCents`/`purchaseCostCents`, `scheduled` item id uniqueness and ledger balance all checked by `assertStateInvariants` on every tick and persisted read. |
| Observation / alert | `get_machinery_status` reports acquired assets (`machinery.ts:239-300`); `get_nav_breakdown` publishes machinery resale/quotes (`tools/registry/observability.ts:558+`). |
| Ledger / NAV settlement | Buy: single `equipment`/`cash` posting. Lease: `rent` debit + `cash` credit each month; leased asset carries `resaleValueCents: 0` (`machinery.ts:793-794`) so it adds no NAV, and payments are expenses. |
| Source symbols | `equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`, `#sellMachine`; `machinery.ts#nextMachineId`, `#equipmentLeadTimeDays`; `registry/machinery.ts#buy_machine`, `#lease_machine`; `engine/state/invariants.ts#assertStateInvariants`. |

## Gate assessment

- **Exposed** — pass for price/residual/lease, but factory options (`options`, `optionIds`, `option_ids`) are read by the buy/lease handlers (`machinery.ts:141, 713`) yet absent from those tools' per-tool fallback keys. `fallbackArgKeysFor` (`input-schema-fallbacks.ts:574-590`) merges only the per-tool table and `COMMON_TOOL_ARG_KEYS`, neither of which contains `options`. Dispatch validation is broader (`registry.ts#validationSchemaFor` uses `ALL_TOOL_ARG_KEYS`, which includes `options`), so this is a provider-schema gap, not a handler failure → MW-25-06.
- **Reachable** — pass.
- **Executed** — pass in source (duplicate, cash and catalog guards precede mutation).
- **Effective** — pass.
- **Observable and recoverable** — pass through status/NAV tools.
- **Settled and durable** — pass in source; no runtime tick was replayed.
- **Repeatable and economical** — second purchase refused, lease schedules 12 payments; economics not probed.

**Evidence class: source-verified.** No live `buy_machine`/`lease_machine` invocation was performed.
