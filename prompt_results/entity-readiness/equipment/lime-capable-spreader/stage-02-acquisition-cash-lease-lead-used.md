# Stage 2: Acquisition: cash, lease, lead time and used condition

Verdict: **Functional**, with finding **USED-BASIS** (used NAV under half the paid price).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `buy_machine`, `lease_machine` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`). |
| Schema | Handler-read fallback schema; `recommendationId` admitted and snake_case alias normalised by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (COMMON-06 resolved). |
| Handler | `buy_machine` (`machinery.ts:848-1349`), `lease_machine` (`machinery.ts:1689-1855`). |
| Engine mutation | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `#leaseMachineCostCents(monthly, months) = monthly × months`. |
| Cash | One balanced `equipment` debit / `cash` credit of `costCents` (2,400,000 new), then `buyMachine(..., {cashAlreadyPosted:true})`. |
| Lead time | `equipmentLeadTimeDays` returns the catalog 7; `availableYearIndex/Day` are stamped and `machineDelivered` gates binding until then (`machinery.ts:704-755`). |
| Late order | `LEAD_TIME_EXCEEDS_HORIZON` when arrival ordinal exceeds day 365 of the run year (`machinery.ts:995-1010`). |
| Lease | Month 1 `rent`/`cash` 54,000¢, months 2-12 scheduled; lease expiry stamped; `resaleValueCents: 0`. |
| Duplicate guard | `duplicateEquipmentAcquisition` → `DUPLICATE_EQUIPMENT`. |
| Used condition | `USED_MACHINE_CONDITION` 58, 2,000 h, price 1,260,000¢, immediate delivery (`leadTimeDays = used ? 0 : catalog`). |
| Invariants | `assertStateInvariants` on post-invoke state in the dispatcher. |
| Observation | `get_machinery_status`: `delivered`, `availableDay`, `leaseExpiry*`, `resaleValueCents`, `saleQuoteCents`. |
| Ledger / NAV | Balanced postings; leased kit is zero NAV. |
| Evidence class | source-verified. |

## Assessment

The purchase debits the price once and the spreader is unusable until the seven-day lead clears; an order that cannot arrive inside the horizon is refused with a specific code. Leasing posts the same first-month rate and schedules the rest, with no equity and repossession at expiry, so a leased spreader is not free permanent capacity. Used condition lowers the price and the work-rate factor (`machineWorkRateFactor(58) = 0.86`) and raises `breakdownHazard`.

## Gap: used NAV basis

Used price 1,260,000¢, but NAV is
`appraisalResaleCents({appraisalCents: 2,400,000 × 0.58 = 1,392,000,
engineHours: 2000, ageYears: 2, haircutPct: 0.25})` = `1,392,000 × 0.5 × 0.75`
= **522,000¢** (`src/farmbench/engine/machinery.ts#realisticResaleValueCents`,
`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`). The buyer
pays 1,260,000 and books 522,000: a 738,000¢ immediate loss. See
[findings-and-fixes.md](findings-and-fixes.md#used-basis-used-lime-spreader-nav-is-under-half-its-price).
