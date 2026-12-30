# 2. Acquisition: cash, lease and used condition

## Scope anchor

`buy_machine` debits 900000¢ once, records one unique asset and refuses a
double purchase. `leaseMachineCostCents` charges 20250¢ through the ledger with
a zero-day lead. Used condition 58 with 2000 h lowers price, lowers
`machineWorkRateFactor` and raises `breakdownHazard`. `postLedgerEntry` and
`assertStateInvariants` balance cash/asset in one transaction.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Cash purchase | `tools/registry/machinery.ts#buy_machine` (~874-1350); `engine/equipment-acquisition.ts#buyMachine` (line 49) | Looks up the catalog row, checks tier, used availability, duplicate equipment, idempotent replay marker, lead-time horizon, cash, then posts `equipment` debit / `cash` credit via `applyEffects`, then appends the machine with `cashAlreadyPosted: true` and `recordPurchaseBasis`. Cash does not move twice. | source-verified |
| Unique asset / no double purchase | `duplicateEquipmentAcquisition` (machinery.ts line 600), `nextMachineId`, `equipment_order:` marker | Any fleet row with the same `equipmentId` blocks a second acquisition with `DUPLICATE_EQUIPMENT` (`enablingTool: sell_machine`). Repeating the identical same-day intent replays `idempotentReplay: true` and returns the existing machine, no second debit. A caller `machineId` is ignored and echoed in `ignoredArgs`; the id is minted from persisted sequence. | source-verified |
| Lease charge | `tools/registry/machinery.ts#lease_machine` (~1802-2050); `equipment-acquisition.ts#leaseMachineCostCents` (line 159) | `leaseMachineCostCents(monthly, 1)` prices month 1 as 20250¢ (`rent` debit / `cash` credit); 11 further payments `LEASE-<id>-2..12` are scheduled at 30-day intervals. `lead_time_days: 0` means immediate delivery (`delivered: true`). Leased kit gets `resaleValueCents: 0`, `fullConditionValueCents: 12 × monthly`, and cannot be sold/auctioned (`LEASED_MACHINE`). | source-verified |
| Used condition | `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000` (machinery.ts ~644-650); buy handler machine literal | Used purchase sets `condition: 58`, `engineHours: 2000`, `lastServiceEngineHours: 2000`, `purchaseCostCents: 472500`, `fullConditionValueCents: 900000`, and `resaleValueCents` via `realisticResaleValueCents(..., 58, clock)`; used delivery is same-tick (`leadTimeDays: 0`). | source-verified |
| Rate / hazard consequence | `machinery.ts#machineWorkRateFactor` (line 362), `#breakdownHazard` (line 288) | `machineWorkRateFactor(58) = 0.8 + ((58−40)/30)×0.1 = 0.86` (below the 1.0 at ≥70), and `breakdownHazard` uses `(100−58)/100 = 0.42` as the condition factor. Used is priced lower and works slower/breaks more readily than new. | source-verified |
| Balance / invariants | `engine/ledger.ts#postLedgerEntry`, `runner/dispatcher.ts` line 1660 `assertStateInvariants(nextState)` | The dispatcher asserts invariants on the post-invoke state for every mutating tool; ledger postings balance `equipment`/`rent` against `cash`. | source-verified |
| Acquisition owner time | `EQUIPMENT_ACQUISITION_OWNER_HOURS` (0.25 h buy/lease) | Charged via `withEquipmentOwnerHours`; capped at 16 h/day (`NO_OPERATOR` above). | source-verified |

## End-to-end trace

`buy_machine` → handler validation → `applyEffects('post')` → `buyMachine` →
`withRecomputedResale` not needed on buy (resale literal set) → `assertStateInvariants`
in dispatcher. `lease_machine` → `leaseMachineCostCents` → `applyEffects('post')`
→ machine appended + `scheduled` lease payments → Night `repossessExpiredLeases`
(at expiry). No observation change beyond `get_machinery_status`/`get_finance`.

## Verdict

**Fully functional (source-verified)** for cash, lease and used acquisition.

## Related findings

- F-03/F-04 in [findings-and-fixes.md](findings-and-fixes.md): the used-price
  field is the used purchase price, not a residual, and the auction age constants
  are legacy (not this stage, but affects the price basis).
