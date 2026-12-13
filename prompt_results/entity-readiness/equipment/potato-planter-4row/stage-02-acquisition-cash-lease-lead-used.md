# Stage 2: Acquisition: cash, lease, 28-day lead and used condition

Verdict: **Functional**, with finding **USED-BASIS**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `buy_machine`, `lease_machine` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`). |
| Schema | Handler-read fallback schema; `recommendationId` admitted via `input-schema-fallbacks.ts#fallbackArgKeysFor` (COMMON-06 resolved). |
| Engine | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `#leaseMachineCostCents`. |
| Cash | One `equipment`/`cash` posting of 2,600,000¢, then `buyMachine(..., {cashAlreadyPosted:true})`. |
| Lead | Catalog 28; `availableYearIndex/Day` stamped; `machineDelivered` gates binding (`machinery.ts:704-755`). |
| Late order | `LEAD_TIME_EXCEEDS_HORIZON` when arrival exceeds day 365 (`machinery.ts:995-1010`); planting-window advice also refuses (`latePlantingWindowVerdict`). |
| Tier gate | `machineTierAllowedFor` (`equipment-acquisition.ts:38-50`): T2 needs `equipment_training` from a worker or the persisted tier stamp; refusal `TIER_NOT_QUALIFIED` names `manage_workforce` certify. |
| Lease | Month 1 `rent`/`cash` 58,500¢, months 2-12 scheduled, expiry stamped, zero NAV. |
| Duplicate guard | `DUPLICATE_EQUIPMENT` (`machinery.ts:980`, `:1767`). |
| Used | Condition 58, 2,000 h, 1,365,000¢, immediate delivery; rate 0.86; higher hazard. |
| Invariants | `assertStateInvariants` post-invoke in the dispatcher. |
| Observation | `get_machinery_status` delivery/lease/resale fields. |
| Ledger / NAV | Balanced; leased kit zero NAV. |
| Evidence class | source-verified. |

## Assessment

Purchase debits once, minting a unique asset that is unusable for 28 days; a too-late order is refused specifically. Leasing charges 58,500¢ with the same lead and no equity. The T2 certification gate is a real prerequisite with an actionable enabling tool.

## Gap: used NAV basis

`appraisalResaleCents({appraisalCents: 2,600,000 × 0.58 = 1,508,000,
engineHours: 2000, ageYears: 2, haircutPct: 0.25})` = `1,508,000 × 0.5 × 0.75` =
**565,500¢** against a 1,365,000¢ paid price (`machinery.ts#realisticResaleValueCents`;
`transaction-friction.ts#appraisalResaleCents`): a 799,500¢ immediate loss. See
[findings-and-fixes.md](findings-and-fixes.md#used-basis-used-planter-nav-is-under-half-its-price).
