# Stage 2: Acquisition: cash, lease and used condition

Verdict: **Functional**, with finding **USED-BASIS** (used NAV under half the paid price).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `buy_machine` and `lease_machine` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`). |
| Schema | Fallback arg schema from handler reads; `recommendationId` is admitted by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` with the snake_case alias normalised (COMMON-06 resolved). |
| Handler | `buy_machine` invoke at `machinery.ts:848-1349`; `lease_machine` at `machinery.ts:1689-1855`. |
| Engine mutation | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` appends the asset and records purchase basis; `#leaseMachineCostCents(monthly, months)` is `monthly × months`. |
| Cash posting | One balanced `equipment` debit / `cash` credit of `costCents` via `applyEffects` (`machinery.ts:1272-1296`), then `buyMachine(..., {cashAlreadyPosted:true})` so cash is not debited twice. |
| Lease posting | Month 1 `rent` debit / `cash` credit at the published monthly rate; months 2-12 scheduled at 30-day intervals (`machinery.ts:1820-1875`). |
| Duplicate guard | `duplicateEquipmentAcquisition` (`machinery.ts:606`, called at 980 and 1767) → `DUPLICATE_EQUIPMENT` with `enablingTool: sell_machine`. |
| Used condition | `USED_MACHINE_CONDITION` 58 and 2000 engine hours (`machinery.ts` machine literal in the buy handler); price is `used_price_cents` 787,500. |
| Persisted state | `leased: true`, `resaleValueCents: 0`, lease expiry stamps on lease; `purchaseCostCents` and `fullConditionValueCents` on purchase. |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`. |
| Observation | `get_machinery_status` publishes lease expiry/remaining days and resale/book/sale quotes. |
| Ledger / NAV | Cash and equipment legs balance; leased kit is worth zero in NAV (`realisticResaleValueCents` returns 0 when `leased`). |
| Evidence class | source-verified. |

## Assessment

Cash purchase debits exactly 1,500,000¢ once, records a unique asset id from the
persisted high-water sequence and refuses a second identical acquisition.
Leasing charges 33,750¢ for month 1 and schedules eleven more payments; a leased
picker carries no equity and is repossessed at expiry (`repossessExpiredLeases`,
`machinery-system.ts:1641`), so it never becomes free permanent capacity.

Used condition is a genuine downgrade: condition 58 gives
`machineWorkRateFactor(58) = 0.86` versus 1.0 for a new unit
(`machinery.ts:427-434`), and `breakdownHazard` rises with `(100-condition)/100`
(`machinery.ts:342-352`).

## Gap: used NAV basis

A used picker costs 787,500¢ but its stamped NAV is
`appraisalResaleCents({appraisalCents: 1,500,000 × 0.58 = 870,000, engineHours:
2000, ageYears: 2, haircutPct: 0.25})` = `870,000 × (1 − 0.4 − 0.1) × 0.75` =
**326,250¢** (`src/farmbench/engine/machinery.ts#realisticResaleValueCents`,
`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`). The agent
pays 787,500 and books 326,250: a 461,250¢ immediate loss. See
[findings-and-fixes.md](findings-and-fixes.md#used-basis-used-stone-picker-nav-is-under-half-its-price).
