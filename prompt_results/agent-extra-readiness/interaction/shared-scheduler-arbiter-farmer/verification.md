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
