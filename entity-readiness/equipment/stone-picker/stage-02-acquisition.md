# Stage 2 — Acquisition: cash, lease and used condition

**Status: Partially functional.** Cash purchase and used pricing are source-verified
real mutations. The lease path charges correctly but never returns the asset, and the
`leased` guard later used by auctions is never written (SP-03).

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `buy_machine` debits 1,500,000¢ once and appends one asset | source-verified | `tools/registry/machinery.ts#buy_machine` lines 315-505; `post` legs 463-480; `buyMachine` `engine/equipment-acquisition.ts:17-44` | pass |
| Second purchase refused / unique id | source-verified | `machinery.ts:356-363` `DUPLICATE_MACHINE`; `nextMachineId` at 82-90; `assertUnique` at `state/invariants.ts:794` | pass |
| `leaseMachineCostCents` = 33,750 × months, charged via ledger | source-verified | `equipment-acquisition.ts:70-76`; `machinery.ts#lease_machine` 705-758 (month 1), 763-779 (months 2-12); `finance/obligations-night.ts#machineryLeaseNight` 334-379 | pass for charging |
| Zero-day lead for new picker | committed-artifact + source-verified | `equipment.json lead_time_days: 0`; `machinery.ts#equipmentLeadTimeDays` (`engine/machinery.ts:347-365`) | pass |
| Leased picker does not become free permanent capacity | source-verified | `lease_machine` never stamps `leased`/expiry on the machine (`machinery.ts:785-811`); no night removal path; `machineAuctions` guard checks `machine.leased` (`machinery-auction.ts:44-50`) | **fail (SP-03)** |
| Used condition 58 / 2,000 h: lower price, lower rate factor, higher hazard | source-verified | `USED_MACHINE_CONDITION = 58` (`engine/machinery.ts:335`); `machinery.ts:333-445`; `machineWorkRateFactor` at 214-221 → 0.86; `breakdownHazard` at 201-211 → 0.073 at ≥10 h | pass |
| Ledger/invariants balance in one transaction | source-verified | `applyEffects` `post` at `machinery.ts:463-483`; `assertLedgerBalanced` + cash equality at `state/invariants.ts:697-700` | pass |

## Full trace

- **Public tool/action + exact schema.** `buy_machine` (action `buy`, phase `M/A/E`,
  schema keys `equipmentId`/`equipment_id`, `machineId`/`machine_id`, `used`,
  `financed`; `options` is read by the handler but absent from the fallback schema —
  SP-12). `lease_machine` (action `lease`, same key set).
- **Registration/availability.** both in `machineryToolEntries` (`machinery.ts:306-507`,
  `680-840`), spread once at `registry.ts:169`; phase `M/A/E`; no state predicate.
- **Handler.** `buy_machine.invoke` resolves catalog truth, computes `costCents`
  (new 1,500,000 or used 787,500), checks cash at `machinery.ts:418-424`, posts the
  equipment/cash legs, then calls `buyMachine(posted, machine, cost, {cashAlreadyPosted:true})`.
  `lease_machine.invoke` computes `monthlyCents` from `lease_cents_per_month`, posts
  rent/cash at `machinery.ts:741-758`, schedules 11 more payments and schedules
  delivery via `equipmentLeadTimeDays` (0).
- **Engine mutation.** `buyMachine` appends the asset and records purchase basis;
  `sellMachine` removes it (`equipment-acquisition.ts:46-68`). `recordPurchaseBasis`
  in `engine/tax.ts` tags the basis. `leaseMachineCostCents` is a **reporting** helper
  used only in the tool response (`machinery.ts:823`), not the charging site.
- **Scheduler/Night caller.** `machineryLeaseNight` settles due scheduled lease
  payments on the Night finance pass (`finance/obligations-night.ts:334-379`) and
  removes the schedule item; it does not release the machine at expiry.
- **Persisted state + invariants.** `machineId`, `equipmentId`, `condition`,
  `engineHours`, `lastServiceEngineHours`, `purchaseCostCents`, `fullConditionValueCents`,
  `resaleValueCents`; used unit carries condition 58 / 2,000 h
  (`machinery.ts:430-445`). Invariants at `invariants.ts:794`, `842`, `896-904`,
  `697-700`.
- **Observation/alert.** `get_machinery_status` reports `condition`, `engineHours`,
  `resaleValueCents`, `fullConditionValueCents`, `delivered`, `availableDay`
  (`machinery.ts:239-300`); no leased/expiry readout.
- **Ledger/NAV settlement.** purchase: `equipment` debit / `cash` credit
  (`machinery.ts:463-480`); lease: `rent` debit / `cash` credit now and each night
  (`machinery.ts:741-758`, `obligations-night.ts:352-374`). Leased asset has zero
  `resaleValueCents`, so NAV `machinery` bucket (`scoring.ts:461`) correctly excludes
  it — but it remains usable capacity indefinitely (SP-03).
- **Exact source symbols.** `catalog/data/equipment.json#stone_picker`;
  `tools/registry/machinery.ts#buy_machine`, `#lease_machine`;
  `engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`;
  `engine/machinery.ts#USED_MACHINE_CONDITION`, `#machineWorkRateFactor`, `#breakdownHazard`,
  `#equipmentLeadTimeDays`; `engine/finance/obligations-night.ts#machineryLeaseNight`;
  `engine/state/invariants.ts#assertStateInvariants`.
- **Evidence class.** source-verified for all code claims; committed-artifact for the
  catalog literals; no runtime probe.
