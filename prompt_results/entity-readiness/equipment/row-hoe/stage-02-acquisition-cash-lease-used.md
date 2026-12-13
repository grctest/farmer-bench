# Stage 2: Acquisition: cash, lease and used condition

Verdict: **Functional**, with finding **USED-BASIS**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `buy_machine`, `lease_machine` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`). |
| Schema | Handler-read fallback schema; `recommendationId` admitted via `input-schema-fallbacks.ts#fallbackArgKeysFor` (COMMON-06 resolved). |
| Engine | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `#leaseMachineCostCents`. |
| Cash | One `equipment`/`cash` posting of 400,000¢, then `buyMachine(..., {cashAlreadyPosted:true})`. |
| Duplicate guard | `duplicateEquipmentAcquisition` → `DUPLICATE_EQUIPMENT` (`machinery.ts:980`, `:1767`). |
| Lead | Catalog 0: yard-immediate for buy and lease. |
| Used | Condition 58, 2,000 h, 210,000¢; `machineWorkRateFactor(58) = 0.86`; hazard rises. |
| Invariants | `assertStateInvariants` on post-invoke state in the dispatcher. |
| Observation | `get_machinery_status` resale/book/sale quotes and lease fields. |
| Ledger / NAV | Balanced; leased kit is zero NAV. |
| Evidence class | source-verified. |

## Assessment

The purchase debits once, mints a unique asset and refuses a second identical
buy; the lease charges 9,000¢ and schedules eleven more payments with no equity.
Used condition is a genuine downgrade in rate and hazard.

## Gap: used NAV basis

`appraisalResaleCents({appraisalCents: 400,000 × 0.58 = 232,000, engineHours:
2000, ageYears: 2, haircutPct: 0.25})` = `232,000 × 0.5 × 0.75` = **87,000¢**
against a 210,000¢ paid price (`src/farmbench/engine/machinery.ts#realisticResaleValueCents`;
`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`): a
123,000¢ immediate loss. See
[findings-and-fixes.md](findings-and-fixes.md#used-basis-used-row-hoe-nav-is-under-half-its-price).
