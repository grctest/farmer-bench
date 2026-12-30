# 01 — Identity, role string and how the agent inhabits it

**Stage verdict: pass (with a latent invariant gap, F-10).**

## Trace

| Step | Evidence (symbol / line) | Evidence class |
|---|---|---|
| Owner id | `src/farmbench/engine/delegation.ts:34` `ORG_OWNER_ID = 'W-owner'` | source-verified |
| Role string | `delegation.ts:112-121` `orgChart` emits the owner node with `role: 'owner'`, `managerId: 'W-owner'` | source-verified |
| Owner is root | `orgChart` always prepends the owner node; `assertOrgHierarchy` walks every non-owner node's manager chain to `ORG_OWNER_ID` (`delegation.ts:149-229`) | source-verified |
| Opening state | `src/farmbench/engine/scenario.ts` `buildStartingState` sets `extendedSystems.wellbeing` and no `labour` field; no hired worker exists | source-verified |
| Owner not a `WorkerState` | `src/farmbench/engine/state/types.ts:471` `labour?: LabourState`; owner hours/fatigue live in `extendedSystems.wellbeing` (`types.ts:218`) | source-verified |
| `W-owner` row rejected | `delegation.ts:149-156`: an **employed** `worker.id === ORG_OWNER_ID` throws `duplicate owner worker id W-owner`; `assertDelegationState` (`invariants-extra.ts:732`) calls it from the invariant hub | source-verified |
| `workerAvailable` does not govern owner | `workerAvailable(worker: WorkerState, hours)` (`labor.ts:518-528`) has no owner path; the scheduler's owner branch uses `wellbeing.fatigue` (`scheduler/index.ts:282-298`) | source-verified |
| Hire cannot duplicate owner | `hire_worker` returns `WORKER_ID_RESERVED` for `workerId === 'W-owner'` (`tools/registry/labor.ts:344-353`); role vocabulary excludes `owner` (`registry/labor.ts:358-366`, `labour-management.ts:123-131`) | source-verified |
| Promote / fire cannot touch owner | `promote_worker` rejects `workerId === ORG_OWNER_ID` (`registry/labor.ts:773-783`); `fire_worker` rejects `W-owner` (`registry/labor.ts:1081-1088`) | source-verified |
| Unpriced labour | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (`labor.ts:532`), `ownerLaborCostCents` returns 0 (`labor.ts:670-675`), `ownerWorkOutcome` returns `costCents: 0` (`labor.ts:678-686`) | source-verified |
| `settleWorkerPay` does not post owner wage | owner branch in `labor-system.ts:733-741` resets `payAccruedCents: 0` and sets `lastSettledPayCents: ownerLaborCostCents(...)=0`; `settleWorkerPay` itself has no owner guard (F-09) | source-verified |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | yes — `get_org_chart`, `get_owner_status`, `get_action_capacity` always available | `tools/registry/delegation.ts:123`, `registry/observe.ts:1815`, `registry/scheduler.ts:194` |
| Reachable | yes — opening observation carries `owner` with 0 reports and 0 hours | `observe.ts:6520-6534` |
| Executed | yes — orgChart/assertOrgHierarchy read and validate live state | `delegation.ts` |
| Effective | yes — invitations cannot create a second owner; owner is root | `registry/labor.ts:344` |
| Observable | yes — `owner` block, `get_org_chart` | `observe.ts:6520`, `get_org_chart` |
| Settled / durable | yes — owner state in `extendedSystems.wellbeing`, checked by invariants (`invariants-extra.ts:3169-3189`) | source-verified |
| Repeatable | not recommended for runtime claim — no fixed-seed run | not re-probed |

## Gaps

- **F-10 (Low):** `assertOrgHierarchy` rejects only an *employed* `W-owner` WorkerState; a
  non-employed `W-owner` row passes, though no tool creates one.
- **F-09 (Low):** zero-wage is structural (owner is not in `labour.workers` and the Night
  branch skips it); the published `OWNER_LABOR_COST_CENTS_PER_HOUR` has no live consumer and
  `settleWorkerPay` itself has no owner guard.
