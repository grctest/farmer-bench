# Verification

## Fixed setup

- Seed: 42 (persona example `--seed 1`; brief fixes 42)
- Ruleset: `realism_v1`
- Opening scenario: `standard diversified farm`
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized)

## What was verified

- `sortWorkOrders` orders by priority desc then due/created/id and round-robins
  enterprises inside each bucket (`work-orders.ts:1452-1514`).
- `selectNextQueuedOrder` uses the same sort plus a 40-tick starvation override
  (`:1647-1669`).
- `preemptForHigherPriority` is reachable through `preemptQueuedOrder` from the
  live dispatch loop (`index.ts:1216-1229`, `:1481-1517`).
- The dispatch loop calls sort/select/preempt and settles progress through
  `advanceWorkOrder` (`index.ts:732`, `:1039`, `:1148`).
- Observation exposes priority (`observe-views.ts:3198`) and enterprise id when
  set (`:3214-3216`).

## What was not verified

- No 365-day run was executed, so per-enterprise progress and actual starvation
  outcomes are not observed.
- No `--seed 1` dispatcher probe was authorized.

## Search queries used

- `rg "sortWorkOrders|preemptForHigherPriority|selectNextQueuedOrder" src/farmbench`
- `rg "enterpriseId" src/farmbench`
- `rg "advanceWorkOrder|completeWorkOrder|progressed\.push|effects\.push" src/farmbench/engine/scheduler/index.ts`
- `rg "priority" src/farmbench/engine/observe-views.ts`

## Evidence summary

Source-verified: 3 findings (1 Medium, 2 Low). The prompt's suspected
strict-priority starvation seam is **not** present in the current code; the
real gaps are operator preemption and enterprise identity.

## Enhancement pass

Re-verified every material claim against current source; runtime not re-probed
(no dispatcher probe authorized; fixed setup would be seed 42, current ruleset,
"standard diversified farm", 365 days).

Re-verified (source-verified):

- `sortWorkOrders` comparator and per-priority enterprise round-robin -
  `src/farmbench/engine/scheduler/work-orders.ts:1452-1514`.
- Live callers - `scheduler/index.ts:732` (active), `:1148` (selection),
  `carry-over.ts:486` (paused), `index.ts:1557,1592,1688` (resume).
- `preemptQueuedOrder` machine-only candidate filter and `machineId`-only pass -
  `scheduler/index.ts:1490-1508`; `preemptForHigherPriority` accepts
  `operatorId` - `work-orders.ts:1576-1585`.
- `enterpriseId: input.enterpriseId ?? input.fieldId` - `work-orders.ts:608`;
  bucket key - `:1489`; selection tie-break - `:1665-1666`.
- `STARVATION_WAIT_TICKS = 40` private - `work-orders.ts:1638`, used `:1656`;
  absent from `lat.md/scheduler.md` (`#Scheduling loop`, `#Carry-over and resume`).
- Observation: priority `observe-views.ts:3198`, enterprise id `:3214-3216`,
  queued notice `:3296`.
- Truck binding is a machine binding - `boundTruckSlots`
  `scheduler/index.ts:518-555`, `isTruckMachine` `capacity.ts:219-231`.

Corrections found: the truck-preemption sub-claim in F02-1 is wrong (trucks are
machines bound through `machineId`); the `diversification.ts:655` citation in
F02-2 is `retire_enterprise` input parsing, and no caller passes `enterpriseId`
to `createWorkOrder` at all. New: NEW-01 (capability-blind preemption churn).

What could not be verified: 365-day per-enterprise progress and actual
starvation outcomes (needs an authorized dispatcher run); nothing here was
runtime-probed.

Search queries used: `preemptForHigherPriority|preemptQueuedOrder|sortWorkOrders|selectNextQueuedOrder|STARVATION_WAIT_TICKS|enterpriseId: input.enterpriseId`
over `src/farmbench`; `enterpriseId` over `src/farmbench/tools`;
`enterpriseId:` and `enterpriseId\?` over `src/farmbench`; `truckId|truck` over
`src/farmbench/engine/scheduler`; `createWorkOrder\(` and `status: 'proposed'`
over `src/farmbench`.

Evidence-class summary: source-verified 4 (F02-1, F02-2, F02-3, NEW-01);
runtime-probed 0; committed-artifact 0; historical 0. Dispositions: confirmed 1,
corrected 2, invalidated 0, new 1.
