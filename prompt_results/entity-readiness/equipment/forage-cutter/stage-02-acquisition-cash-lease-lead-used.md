# Stage 2: Acquisition: cash, lease, lead time and used condition

Verdict: **Functional**, with finding **USED-BASIS**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `buy_machine`, `lease_machine` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`). |
| Schema | Handler-read fallback schema; `recommendationId` admitted via `input-schema-fallbacks.ts#fallbackArgKeysFor` (COMMON-06 resolved). |
| Engine | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `#leaseMachineCostCents`. |
| Cash | One `equipment`/`cash` posting of 1,200,000¢, then `buyMachine(..., {cashAlreadyPosted:true})`. |
| Lead | Catalog 7; `availableYearIndex/Day` stamped; `machineDelivered` gates binding (`machinery.ts:704-755`). |
| Late order | `LEAD_TIME_EXCEEDS_HORIZON` (`machinery.ts:995-1010`). |
| Lease | Month 1 `rent`/`cash` 27,000¢, months 2-12 scheduled, expiry stamped, zero NAV. |
| Duplicate guard | `DUPLICATE_EQUIPMENT` (`machinery.ts:980`, `:1767`). |
| Used | Condition 58, 2,000 h, 630,000¢, immediate delivery; rate 0.86; higher hazard. |
| Invariants | `assertStateInvariants` post-invoke in the dispatcher. |
| Observation | `get_machinery_status` delivery, lease and resale fields. |
| Ledger / NAV | Balanced; leased kit zero NAV. |
| Evidence class | source-verified. |

## Assessment

Purchase debits once, the seven-day lead gates use, a too-late order is refused
specifically, and leasing charges the same lead with no equity.

## Gap: used NAV basis

`appraisalResaleCents({appraisalCents: 1,200,000 × 0.58 = 696,000,
engineHours: 2000, ageYears: 2, haircutPct: 0.25})` = `696,000 × 0.5 × 0.75` =
**261,000¢** against a 630,000¢ paid price (`machinery.ts#realisticResaleValueCents`;
`transaction-friction.ts#appraisalResaleCents`): a 369,000¢ immediate loss. See
[findings-and-fixes.md](findings-and-fixes.md#used-basis-used-cutter-nav-is-under-half-its-price).
