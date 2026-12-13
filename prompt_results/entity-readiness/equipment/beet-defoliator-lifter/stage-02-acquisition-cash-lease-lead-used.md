# Stage 2: Acquisition: cash, lease, 42-day lead and used condition

Verdict: **Functional**, with finding **USED-BASIS**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `buy_machine`, `lease_machine` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`). |
| Schema | Handler-read fallback schema; `recommendationId` admitted via `input-schema-fallbacks.ts#fallbackArgKeysFor` (COMMON-06 resolved). |
| Engine | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `#leaseMachineCostCents`. |
| Cash | One `equipment`/`cash` posting of 8,500,000¢, then `buyMachine(..., {cashAlreadyPosted:true})`. |
| Lead | Catalog 42; availability stamped; `machineDelivered` gates binding (`machinery.ts:704-755`); `LEAD_TIME_EXCEEDS_HORIZON` refusal (`:995-1010`). |
| Lifting window | `liftingWindowRefusal` at buy and lease (`machinery.ts:1011-1030`), returning `OUTSIDE_LIFTING_WINDOW` with the window data. |
| Tier gate | `machineTierAllowedFor` (`equipment-acquisition.ts:38-50`): T3 needs `equipment_training`; `TIER_NOT_QUALIFIED` names `manage_workforce`. |
| Lease | Month 1 `rent`/`cash` 191,250¢, months 2-12 scheduled, expiry stamped, zero NAV. |
| Duplicate guard | `DUPLICATE_EQUIPMENT` (`machinery.ts:980`, `:1767`). |
| Used | Condition 58, 2,000 h, 4,462,500¢, immediate delivery; rate 0.86; higher hazard. |
| Invariants | `assertStateInvariants` post-invoke. |
| Observation | `get_machinery_status` delivery/lease/resale fields. |
| Ledger / NAV | Balanced; leased kit zero NAV. |
| Evidence class | source-verified. |

## Assessment

Purchase debits once, the 42-day lead gates use, and an order placed outside the lifting window is refused specifically on both buy and lease. Leasing charges the monthly rate with the same lead and no equity. Used is a genuine downgrade.

## Gap: used NAV basis

`appraisalResaleCents({appraisalCents: 8,500,000 × 0.58 = 4,930,000,
engineHours: 2000, ageYears: 2, haircutPct: 0.25})` = `4,930,000 × 0.5 × 0.75` =
**1,848,750¢** against a 4,462,500¢ paid price (`machinery.ts#realisticResaleValueCents`;
`transaction-friction.ts#appraisalResaleCents`): a 2,613,750¢ immediate loss. See
[findings-and-fixes.md](findings-and-fixes.md#used-basis-used-beet-set-nav-is-under-half-its-price).
