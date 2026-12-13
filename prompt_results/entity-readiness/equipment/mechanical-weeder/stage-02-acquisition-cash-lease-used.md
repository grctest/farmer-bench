# Stage 2: Acquisition: cash, lease and used condition

Verdict: **Functional**, with finding **USED-BASIS** (used NAV under half the paid price).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `buy_machine`, `lease_machine` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`). |
| Schema | Handler-read fallback schema; `recommendationId` admitted via `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (COMMON-06 resolved). |
| Engine | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `#leaseMachineCostCents`. |
| Cash | One `equipment`/`cash` posting of 900,000¢ (new), then `buyMachine(..., {cashAlreadyPosted:true})`. |
| Duplicate guard | `duplicateEquipmentAcquisition` → `DUPLICATE_EQUIPMENT` (`machinery.ts:980`, `:1767`). |
| Lead | Catalog 0, so `leadTimeDays` is 0 and the machine is yard-immediate; lease observes the same 0. |
| Used | Condition 58, 2,000 h, price 472,500¢; `machineWorkRateFactor(58) = 0.86`; `breakdownHazard` rises with condition. |
| Invariants | `assertStateInvariants` on post-invoke state in `src/farmbench/runner/dispatcher.ts`. |
| Observation | `get_machinery_status` resale/book/sale quotes and lease fields. |
| Ledger / NAV | Balanced; leased kit is zero NAV. |
| Evidence class | source-verified. |

## Assessment

The purchase debits once, creates a unique asset and refuses a second identical one; leasing charges 20,250¢ and schedules the remaining months with no equity. Used condition genuinely lowers the work rate and raises breakdown risk.

## Gap: used NAV basis

Used price 472,500¢, but NAV is
`appraisalResaleCents({appraisalCents: 900,000 × 0.58 = 522,000,
engineHours: 2000, ageYears: 2, haircutPct: 0.25})` = `522,000 × 0.5 × 0.75` =
**195,750¢** (`src/farmbench/engine/machinery.ts#realisticResaleValueCents`,
`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`): a
276,750¢ immediate loss. See
[findings-and-fixes.md](findings-and-fixes.md#used-basis-used-weeder-nav-is-under-half-its-price).
