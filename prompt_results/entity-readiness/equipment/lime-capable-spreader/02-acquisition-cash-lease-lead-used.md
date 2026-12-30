# Stage 2 — Acquisition: cash, lease, lead time and used condition

**Status: Fully functional (source-verified).**

## Cash purchase

- `buy_machine` (`src/farmbench/tools/registry/machinery.ts`, order 44, phase
  `M/A/E`) resolves the catalog row, rejects an unqualified tier
  (`machineTierAllowedFor`: T1 needs no certification), parses factory options
  and computes `costCents = purchase_price_cents + optionPriceCents`
  (2,400,000¢ bare, + 60,000¢ with the kit).
- `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)` = **7** for a new
  spreader. The machine is stamped with `leadTimeDays`, `orderedYearIndex/Day`
  and `availableYearIndex/Day`; `machineDelivered` gates binding until the
  arrival day (`src/farmbench/engine/machinery.ts#machineDelivered`).
- A late order is refused up front: if `arrivalOrdinal` exceeds day 365 the tool
  returns `LEAD_TIME_EXCEEDS_HORIZON` with `leadTimeDays` and `availableDay`
  (specific, non-destructive). `duplicateEquipmentAcquisition` refuses a second
  spreader with `DUPLICATE_EQUIPMENT` and `enablingTool: 'sell_machine'`.
- Cash posting: `applyEffects` posts `equipment` debit / `cash` credit for the
  full cost once, then `buyMachine(...cashAlreadyPosted: true)` adds the asset
  and `recordPurchaseBasis` records the basis. `buyMachine`
  (`src/farmbench/engine/equipment-acquisition.ts#buyMachine`) itself throws on
  insufficient cash when not already posted into the ledger.
- Idempotency: a repeated identical order on the same day returns the prior
  machine with `idempotentReplay: true` (order key derived from state, inputs and
  options), so cash cannot be debited twice.
- Delivery observation: `applyDeliveryNotices`
  (`src/farmbench/engine/machinery-system.ts#applyDeliveryNotices`) emits a
  once-keyed `MACHINE_DELIVERED` notice when `machineAvailableOrdinal` equals
  today; availability still gates binding (so the 7-day lead is real, not just a
  stamp).

## Lease

- `lease_machine` (order 68) charges month 1 immediately from
  `leaseMachineCostCents(baseMonthlyCents + optionShareCents, 1)` where
  `leaseMachineCostCents(monthly, months) = monthly * months`
  (`src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`).
  Bare: 54,000¢; with kit: 54,000 + ceil(60,000/12) = 59,000¢ / month; 11 further
  payments are scheduled at 30-day intervals to a 12-month total of 708,000¢.
- Lead: the lease path uses the same 7-day `equipmentLeadTimeDays` and
  `LEAD_TIME_EXCEEDS_HORIZON` guard, so capacity is not free or instantaneous.
- Leased kit carries `leased: true`, `resaleValueCents: 0`, no buyout; it is
  refused at `sell_machine` / auction with `LEASED_MACHINE` and is repossessed at
  expiry by `repossessExpiredLeases` (Night).

## Used condition 58 / 2000 h

- `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000`
  (`src/farmbench/engine/machinery.ts`). On `used: true` the tool uses
  `used_price_cents` (1,260,000¢; +60,000 kit), stamps `condition: 58`,
  `engineHours: 2000`, `lastServiceEngineHours: 2000`, and computes a realistic
  resale value via `realisticResaleValueCents` (condition once, hours/age
  depreciation and the 0.25 used-sale haircut). Used listings deliver the same
  tick (`leadTimeDays = 0`, `delivered: true`).
- Mechanical consequences read persisted state: `machineWorkRateFactor(58)` is
  in the 40–69 band (`0.8 + (58−40)/30×0.1 = 0.86`), and `breakdownHazard` rises
  with `(100−58)/100`. `machineHoursUntilService` starts at 100 (last service
  reset to 2000 h).
- Invariants: `assertStateInvariants` runs on post-invoke state from
  `src/farmbench/runner/dispatcher.ts` (line 1660); the ledger is double-entry
  (`postLedgerEntry`) so cash and the equipment asset move together.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `buy_machine`, `lease_machine`, `cancel_machine_order`, `get_machinery_status`; closed schemas admit `used`, `options`, `financed`, `recommendationId` | source-verified |
| Reachable | T1 tier gate passes; lead-7 guard is reachable; idempotent replay path | source-verified |
| Executed | `applyEffects` post → `buyMachine` → `recordPurchaseBasis`; lease schedules 11 payments | source-verified |
| Effective | `machineDelivered` gates binding until arrival; used stamps 58/2000 | source-verified |
| Observable | `MACHINE_DELIVERED` notice; `get_machinery_status` shows delivery state | source-verified |
| Settled | one `equipment`/`cash` posting; asset in `state.machinery.machines` | source-verified |
| Repeatable | same-day idempotent replay; duplicate guard | source-verified |

## Trace

- `buy_machine` → `parseAcquisitionOptions` → `latePlantingWindowVerdict`
  (growth-window check for crops; no-op for a spreader's empty crop scope) →
  `applyEffects` (post) → `buyMachine` → `withEquipmentOrderMarker` →
  `withEquipmentPurchaseSequence` → `withEquipmentOwnerHours`.
- `lease_machine` → `leaseMachineCostCents` → `applyEffects` (post) → machine with
  `leased: true` and 11 `scheduled` lease_payment rows.
- Persistence: `state.machinery.machines`; `state.scheduled`; `state.ledger`.
- Night: `applyDeliveryNotices`, `repossessExpiredLeases`.

## Residual note

`buyMachine` is an engine helper consumed by the tool; it is flagged
`@intentional-unwired` at file level because the tick loop never calls it
directly — the tool handler is the only live caller. That is intended.
