# 02 — Acquisition: cash, lease and used condition

**Verdict: Fully functional (source-verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | Cash purchase debits 700000¢ once | `buy_machine` handler (`src/farmbench/tools/registry/machinery.ts`, order 44) → `applyEffects` post `equipment`/`cash` → `buyMachine` (`src/farmbench/engine/equipment-acquisition.ts`) | source-verified | PASS — `costCents` from `equipment.purchase_price_cents`; one ledger post; `buyMachine` called with `cashAlreadyPosted: true` |
| 2 | Ownership timestamped | `buy_machine` machine literal | source-verified | PASS — `purchaseCostCents`, `fullConditionValueCents = costCents`, `resaleValueCents = costCents`, `condition: 100`, `engineHours: 0`; ordering `orderedYearIndex`/`orderedDay` stamped when `leadTimeDays > 0` |
| 3 | Roller enters the yard inventory | `buyMachine` → `machinery.machines` append | source-verified | PASS |
| 4 | Second purchase refused (no double count) | `duplicateEquipmentAcquisition` → `DUPLICATE_EQUIPMENT` | source-verified | PASS — returns `enablingTool: 'sell_machine'`; also `DUPLICATE_MACHINE` on id collision |
| 5 | Lease price is a live obligation | `lease_machine` (order 68) → `leaseMachineCostCents(baseMonthlyCents, 1)` | source-verified | PASS — month 1 posts `rent`/`cash`; months 2–12 are `scheduled` rows of kind `lease_payment` (11 items) |
| 6 | Lease settles at Night | `machineryLeaseNight` (`src/farmbench/engine/finance/obligations-night.ts`) | source-verified | PASS — `lease_payment` rows are drained once (once-keyed ledger post) |
| 7 | Lease expires, is repossessed, and cannot become free capacity | `repossessExpiredLeases` (`src/farmbench/engine/machinery-system.ts`), `machineCapabilityVerdict` lease-expired branch, `parlorLeaseExpired` | source-verified | PASS — an expired lease refuses binding with `MACHINE_NOT_DELIVERED` (`reason: 'lease_expired'`) and the Night pass removes the machine |
| 8 | Lease carries no equity | `realisticResaleValueCents` returns 0 when `leased === true`; `resaleValueCents: 0` on the lease record | source-verified | PASS — leased kit cannot be sold (`LEASED_MACHINE`) and adds 0 machinery NAV |
| 9 | Zero-day lead time | `equipmentLeadTimeDays` reads `lead_time_days: 0` | source-verified | PASS — `arrivalOrdinal == today`, so no `LEAD_TIME_EXCEEDS_HORIZON` and `delivered` is true on the same tick |
| 10 | Used path: lower price, lower work rate, higher breakdown hazard | `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000` (`src/farmbench/engine/machinery.ts`) | source-verified | PASS — used price 367500¢; `machineWorkRateFactor(58) = 0.86`; `breakdownHazard` at condition 58 is `0.01 + 0.15×0.42×min(1,h/10)` — strictly higher than a new unit |
| 11 | Used resale basis is not a discount label | `realisticResaleValueCents` (condition × hours × 0.75 haircut) | source-verified | PASS — the used machine mints at its engine sale basis, not full price |
| 12 | Invariants balance the transaction | `assertStateInvariants` → `assertLedger` (`accountBalanceCents(cash) === finance.cashCents`), `assertLedgerBalanced` | source-verified | PASS — dispatcher runs `assertStateInvariants` on post-invoke state |

## Trace

- **Public tools / actions / schemas.**
  - `buy_machine` (order 44, phase `M/A/E`, domain `machinery`, generated closed schema via
    `fallbackArgKeysFor`; `DEALER_HANDLER_ARG_KEYS.buy_machine` adds `options`/`optionIds`/`option_ids`/`recommendationId`/`used`).
  - `lease_machine` (order 68, phase `M/A/E`, generated schema; `options`/`optionIds`/`option_ids`).
  - `get_machinery_status` reads the resulting rows.
- **Registration and availability predicate.** `machineryToolEntries` → `TOOL_REGISTRY`;
  phase gate `M/A/E` via `toolsForPhase`; no `available`/`prerequisite` predicate.
- **Handlers.** `src/farmbench/tools/registry/machinery.ts` `buy_machine` invoke and
  `lease_machine` invoke.
- **Engine mutation.** `buyMachine` appends the `MachineState` and records the purchase basis;
  `sellMachine` removes it; the ledger move is `applyEffects` (`post`) → `postLedgerEntry`.
- **Scheduler / Night caller.** `finance/obligations-night.ts#machineryLeaseNight` settles `lease_payment` rows;
  `machinery-system.ts` `repossessExpiredLeases` returns an expired lease on the Night tick.
- **Persisted state and invariants.** `state.machinery.machines[]`, `state.finance.cashCents`,
  `state.ledger`, `state.scheduled[]`; idempotency via `equipment_order:<key>:` marker in
  `programsState.applications` (a replay returns `idempotentReplay: true`); `assertStateInvariants`
  enforces ledger↔cash parity and unique machine IDs.
- **Observation / alert.** `get_machinery_status` rows expose `leased`, `leaseExpiryDay`,
  `leaseRemainingDays`, `condition`, `engineHours`, `hoursUntilService`, `grounded`, `delivered`.
- **Ledger / NAV settlement.** `equipment` debit / `cash` credit for purchase; `rent` debit /
  `cash` credit for lease month 1; scheduled lease payments post through the obligations pass;
  leased machinery contributes 0 to NAV (`resaleValueCents: 0`).
- **Exact source symbols.** `src/farmbench/engine/equipment-acquisition.ts#buyMachine`,
  `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`,
  `src/farmbench/tools/registry/machinery.ts#duplicateEquipmentAcquisition`,
  `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`,
  `src/farmbench/engine/machinery.ts#USED_MACHINE_ENGINE_HOURS`,
  `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`,
  `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases`.
- **Evidence class:** `source-verified`; the committed acceptance suite
  `tests/unit/entity-readiness/equipment-roller.test.ts` (R-02/R-10/R-11) covers the lease
  persistence/disclosure/auction gate (`committed-artifact`).

## Findings raised

None. (Note: `equipment-acquisition.ts` carries a
`// @intentional-unwired` header comment, but `buyMachine` and `leaseMachineCostCents` are
confirmed live callers from the machinery tools, so this is not a dead-code finding.)
