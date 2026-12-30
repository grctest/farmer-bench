# 2. Acquisition: cash, lease and used condition

## Scope anchor

`buy_machine` debits 400000¢ once and refuses a double purchase; the used row hoe
(condition 58, 2000 h) costs 210000¢ and is genuinely worse
(`machineWorkRateFactor` 0.86, higher `breakdownHazard`); `leaseMachineCostCents`
charges 9000¢/month through the ledger with a zero-day lead; the ledger and
invariants balance cash/assets in one transaction.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Cash purchase | `tools/registry/machinery.ts#buy_machine` (`~874-1350`); `engine/equipment-acquisition.ts#buyMachine` (line 49) | Resolves catalog row, checks tier, used availability, duplicate equipment, replay marker, horizon and cash; posts `equipment` debit / `cash` credit through `applyEffects`; appends with `cashAlreadyPosted: true`; `recordPurchaseBasis`. Cash moves once. | source-verified |
| Unique asset / double-buy | `duplicateEquipmentAcquisition` (machinery.ts 600), `nextMachineId`, `equipment_order:` marker | Any fleet row with `equipmentId === 'row_hoe'` blocks a second buy with `DUPLICATE_EQUIPMENT` (`enablingTool: sell_machine`). A repeated same-day intent replays `idempotentReplay: true` and returns the existing unit, no debit. Caller `machineId` is ignored and echoed; ids come from `nextMachineId`. | source-verified |
| Lease charge | `tools/registry/machinery.ts#lease_machine` (`~1802-2050`); `engine/equipment-acquisition.ts#leaseMachineCostCents` (line 159) | Month 1 = `leaseMachineCostCents(9000, 1)` = 9000¢ posted as `rent` debit / `cash` credit; 11 scheduled payments `LEASE-<id>-2..12` every 30 days; `lead_time_days: 0` → `delivered: true`. Leased kit has `resaleValueCents: 0`, cannot be sold/auctioned (`LEASED_MACHINE`), repossessed at expiry. | source-verified |
| Used condition | `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000` (machinery.ts 643-646) | Used buy stamps `condition: 58`, `engineHours: 2000`, `lastServiceEngineHours: 2000`, `purchaseCostCents: 210000`, `fullConditionValueCents: 400000`, resale via `realisticResaleValueCents(..., 58, clock)`. Same-tick delivery. | source-verified |
| Rate / hazard consequence | `machinery.ts#machineWorkRateFactor` (362), `#breakdownHazard` (288) | `machineWorkRateFactor(58) = 0.86` (<1.0 at ≥70); `breakdownHazard` condition factor `(100−58)/100 = 0.42` → higher hazard. Used is genuinely lower price, slower rate, higher hazard. | source-verified |
| Horizon guard | `buy_machine` `LEAD_TIME_EXCEEDS_HORIZON` | Zero-day lead never exceeds the 365-day horizon. | source-verified |
| Balanced posting | `engine/ledger.ts#postLedgerEntry`; `runner/dispatcher.ts` line 1660 | Ledger debits/credits balance per memo; dispatcher asserts `assertStateInvariants(nextState)` post-invoke; `assertStructureReferences`, unique machine ids and non-negative resale/purchase cost are checked. | source-verified |
| Acquisition owner time | `EQUIPMENT_ACQUISITION_OWNER_HOURS` = 0.25 h | Charged via `withEquipmentOwnerHours`; 16 h/day cap (`NO_OPERATOR`). | source-verified |
| Optional financing | `buy_machine` `financed` → `issueTermLoan` | `equipment_loan` term loan; `LOAN_LIMIT_EXCEEDED`/`DUPLICATE_FINANCING`; optional for the hoe path. | source-verified |

## End-to-end trace

`buy_machine` → validation → `applyEffects('post')` (equipment/cash) →
`buyMachine(..., cashAlreadyPosted: true)` → `recordPurchaseBasis` → dispatcher
`assertStateInvariants`. `lease_machine` → `leaseMachineCostCents` →
`applyEffects` (rent/cash) → machine + 11 scheduled payments → Night
`repossessExpiredLeases`.

## Verdict

**Fully functional (source-verified)** for cash, lease and used acquisition.

## Related findings

- F-04: a purchased row hoe never stamps `acquisitionYearIndex/Day`, so
  auction/resale age falls back to the hours proxy; the advertised 4 %/yr age
  curve is a dead legacy constant.

