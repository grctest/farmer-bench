# Stage 2: Acquisition: cash, lease, 35-day lead, custom hire and used condition

Verdict: **Partial**, with findings **HARV-01** (no potato-lift contractor service) and **USED-BASIS**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `buy_machine`, `lease_machine`; custom hire via `hire_contractor` / `manage_forage`-style contractor tools (`src/farmbench/engine/contractor-capacity.ts#bookContractor`). |
| Schema | Handler-read fallback schema; `recommendationId` admitted via `input-schema-fallbacks.ts#fallbackArgKeysFor` (COMMON-06 resolved). |
| Engine | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `#leaseMachineCostCents`. |
| Cash | One `equipment`/`cash` posting of 6,800,000¢, then `buyMachine(..., {cashAlreadyPosted:true})`. |
| Lead | Catalog 35; availability stamped; `machineDelivered` gates binding (`machinery.ts:704-755`); `LEAD_TIME_EXCEEDS_HORIZON` refusal (`:995-1010`). |
| Tier gate | `machineTierAllowedFor` (`equipment-acquisition.ts:38-50`): T2 needs `equipment_training`; `TIER_NOT_QUALIFIED` names `manage_workforce`. |
| Lease | Month 1 `rent`/`cash` 153,000¢, months 2-12 scheduled, expiry stamped, zero NAV. |
| Duplicate guard | `DUPLICATE_EQUIPMENT` (`machinery.ts:980`, `:1767`). |
| Used | Condition 58, 2,000 h, 3,570,000¢, immediate delivery; rate 0.86; higher hazard. |
| Custom-hire services | `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` (`:89-99`): combine_harvest, spraying, hauling, tiling, baling, trucking, till, plant, drill. **No potato/root lifting service.** |
| Hiring out | Custom work settles only for performed acres (`custom-job-market.ts`, `finance.ts#customWorkCompletionKey`). |
| Invariants | `assertStateInvariants` post-invoke. |
| Observation | `get_machinery_status` delivery/lease/resale; `crewPoolStatus` per-service quotes. |
| Ledger / NAV | Balanced; leased kit zero NAV. |
| Evidence class | source-verified. |

## Assessment

Purchase debits once with a 35-day lead; leasing posts the monthly rate with the same lead and no equity; used is a genuine downgrade. The agent can compare against custom-hire quotes for the services that exist, and custom work pays only for performed acres.

## Gaps

- **HARV-01** (Medium): no potato-lift contractor service exists, so the "hire versus own" comparison the persona is asked to make cannot be exercised for this machine. See
  [findings-and-fixes.md](findings-and-fixes.md#harv-01-no-potato-lift-contractor-service).
- **USED-BASIS** (Medium): `appraisalResaleCents({appraisalCents: 6,800,000 × 0.58 = 3,944,000, engineHours: 2000, ageYears: 2, haircutPct: 0.25})` = `3,944,000 × 0.5 × 0.75` = **1,479,000¢** against a 3,570,000¢ paid price (`machinery.ts:618-633`; `transaction-friction.ts:127-142`): a 2,091,000¢ immediate loss.
