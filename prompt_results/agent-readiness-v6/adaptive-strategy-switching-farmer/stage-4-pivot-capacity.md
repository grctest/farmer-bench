# Stage 4 - Pivot B: acquire capacity

Verdict: **Fully functional**.

Goal: leasing/buying land, hiring a hand, buying a machine and activating work all enter the same run, and the new resources reach planting, capacity reporting and scheduler qualification.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Land | `create_lease`/`buy_land` via `leasesToolEntries` (`src/farmbench/tools/registry/leases.ts`) and `landAuctionsToolEntries` (`land-auctions.ts`); parcels/fields materialize | source-verified |
| Labour | `hire_worker` in `laborToolEntries` (`src/farmbench/tools/registry/labor.ts`); onboarding ramp `onboardingRampDays` 14 | source-verified |
| Machinery | `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts`) - buy/lease | source-verified |
| Work | `activate_work_order` (`schedulerToolEntries`, `src/farmbench/tools/registry/scheduler.ts`) re-derives capacity from state | source-verified |
| Capacity | `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts`) = 1 owner + employed hands, serviceable fleet, trucks; `get_action_capacity` reports the same |
| Qualification | `operatorQualifiedForOperation` applies certification/skill/shift caps |
| Cash gates | each acquisition posts through the ledger or refuses before state change |

## Gate results

- Exposed/reachable/executed: pass - materialized ids and paid resources.
- Effective: pass - capacity is derived from state, not a caller number (`offeredRateCents` accepted only to prove it cannot create crews).
- Observable: pass - `get_action_capacity` and desk readouts.
- Settled/durable: pass - payroll, lease obligations, asset records persist.
- Repeatable: pass.

No findings at this stage.
