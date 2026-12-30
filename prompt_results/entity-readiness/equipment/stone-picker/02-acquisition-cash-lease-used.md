# 02 — Acquisition: cash, lease and used condition

Stage verdict: **Fully functional (source-verified)**.
No runtime probe was performed.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Cash purchase price | 1,500,000¢ from `equipment.purchase_price_cents` | `src/farmbench/tools/registry/machinery.ts#buy_machine`; catalog JSON | source-verified / committed-artifact |
| Cash posting | one balanced entry: debit `equipment`, credit `cash` for `costCents` | `buy_machine` `applyEffects` post; `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Asset added once | `buyMachine` appends exactly one machine; `nextMachineId` from persisted issued-id set | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `src/farmbench/core/ids.ts` | source-verified |
| Duplicate purchase refused | `duplicateEquipmentAcquisition(state, equipmentId)` -> `DUPLICATE_EQUIPMENT` with `enablingTool: 'sell_machine'` | `buy_machine` handler | source-verified |
| Idempotent repeat | replay marker on `equipment_order:<key>:` returns `OK` with `idempotentReplay: true` and does not repost | `buy_machine` | source-verified |
| Lease cost math | `leaseMachineCostCents(33750, 1) === 33750` for month 1; months 2–12 scheduled at same rate | `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`; `lease_machine` | source-verified |
| Lease posting | month-1 debit `rent`, credit `cash`; 11 `lease_payment` scheduled items | `lease_machine` `scheduled` loop; `src/farmbench/engine/finance/obligations-night.ts` (`lease_payment`) | source-verified |
| Zero-day lead | `equipmentLeadTimeDays` returns `lead_time_days` (0) so `availableYearIndex/Day` are omitted and `delivered: true` | `lease_machine`; `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` | source-verified |
| Lease does not become free capacity | `leased: true`, `leaseExpiry*`, `purchaseCostCents: 0`, `resaleValueCents: 0`; `sell_machine`/`list_machine_auction` refuse `LEASED_MACHINE`; `machineCapabilityVerdict`/resolveMachineBinding refuse expired lease; `repossessExpiredLeases` removes at expiry | `lease_machine`; `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Used condition applied | `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000` | `buy_machine` used branch; `src/farmbench/engine/machinery.ts` | source-verified |
| Used price | `used_price_cents` 787,500¢ replaces the new price | `buy_machine` `const costCents` | committed-artifact / source-verified |
| Used lowers work-rate | `machineWorkRateFactor(58)` = 0.8 + (58−40)/30×0.1 = **0.86** | `src/farmbench/engine/machinery.ts#machineWorkRateFactor`; consumed in `src/farmbench/engine/scheduler/index.ts` rate lines | source-verified |
| Used raises breakdown hazard | `breakdownHazard(machine, 0.5h)` = 0.01 + 0.15×(42/100)×0.05 ≈ 0.0132 vs ≈0.0108 at condition 100 | `src/farmbench/engine/machinery.ts#breakdownHazard` | source-verified |
| Used resale basis | `realisticResaleValueCents` with condition 58 and 2000 h; `fullConditionValueCents` is the new catalog price so NAV does not compound | `buy_machine`; `src/farmbench/engine/machinery.ts#realisticResaleValueCents` | source-verified |
| Ledger/invariant closure | dispatcher runs `assertStateInvariants` after invoke; `applyEffects` recomputes `finance.cashCents` from ledger | `src/farmbench/runner/dispatcher.ts`; `src/farmbench/engine/effects.ts` | source-verified |
| Purchase basis | `recordPurchaseBasis` sets tax/equipment basis | `src/farmbench/engine/tax.ts#recordPurchaseBasis` | source-verified |
| Financing | optional `equipment_loan` via `issueTermLoan`; constraint checks outstanding loans | `buy_machine` financed branch | source-verified |

## Trace

- **Tool**: `buy_machine` (`order 44`, `phase 'M/A/E'`),
  `lease_machine` (`order 68`, `phase 'M/A/E'`).
- **Handler**: `src/farmbench/tools/registry/machinery.ts` `machineryToolEntries`.
- **Engine mutation**:
  - purchase → `buyMachine` + `applyEffects` ledger post + `withEquipmentOrderMarker`
    + `withCovenantCapex` + owner-hours (0.25 h) via `withEquipmentOwnerHours`.
  - lease → ledger post + `scheduled.push({ kind: 'lease_payment', ... })` +
    `machinery.machines` append.
- **Night caller**: `lease_payment` obligations are settled by
  `src/farmbench/engine/finance/obligations-night.ts`; `repossessExpiredLeases`
  runs on the Night phase of `createMachinerySystem`.
- **Persisted state**: `machinery.machines[]` (`condition`, `engineHours`,
  `lastServiceEngineHours`, `fullConditionValueCents`, `resaleValueCents`,
  `leased`, `leaseExpiryYearIndex/Day`), `scheduled[]`, `ledger`,
  `finance.cashCents`, `programsState.applications` order marker.
- **Observation**: `get_observation` machine view publishes condition, hours,
  service-clock, resale and lease status; `machineryConditionRepairProjection`
  exposes fleet repair projection.
- **Ledger/NAV**: equipment debit on purchase; rent debit on lease; `scoreFarmRun`
  sums `machine.resaleValueCents` (0 for leased).
- **Invariants**: `assertStateInvariants` on post-invoke and tick end.

## Notes

- Lease expiry is stamped at the 12th scheduled payment day (11 × 30 days after
  the lease day); the unit is returned then by `repossessExpiredLeases`.
- `machineTierAllowedFor` only gates T2/T3; T1 stone picker is acquirable without
  an operator certification (correct for T1).
