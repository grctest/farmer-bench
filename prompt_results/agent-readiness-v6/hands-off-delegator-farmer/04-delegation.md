# Stage 4 — Delegation

Public tools: `assign_task`, `delegate_work_order`, `manage_workforce`
(spend limit / specialty / roster).

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Scheduler/Night | Persisted / invariants | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `delegate_work_order` (`registry/delegation.ts:274-325`), M/A/E | requires external labour allowed + employed worker | `delegateWorkOrder(state, orderId, workerId, managerId, operatorQualifiedForOperation)` | scheduler owns execution | order `operatorId`, proposed→queued | `WORK_ORDER_DELEGATED` notice + ops-log entry (deduped, `delegation.ts:734-752`) | authority proxy only here; real costs in scheduler | `engine/delegation.ts#delegateWorkOrder:668-754` | SV — pass |
| Reachable | order must be `queued|proposed` else `WORK_ORDER_NOT_QUEUED`; worker employed else `UNKNOWN_WORKER`; fatigue≥90/injury → `OPERATOR_EXHAUSTED` | enabling hints: `get_work_orders`, `activate_work_order`, `rest_worker`, `manage_workforce` (`registry/delegation.ts:313-321`) | — | scheduler qualification re-checks (`scheduler/index.ts#operatorQualifiedForOperation:283`, callers `:870,1212,1557,1661…`) | — | specific non-destructive codes | — | SV — pass |
| Executed | foreman blocklist `spray|harvest` (`FOREMAN_BLOCKED_OPERATIONS:524`) enforced in `delegateWorkOrder:700-702` **and** scheduler qualification (`scheduler/index.ts:321`) — single shared predicate `foremanCanAssignOrder` | chore allowlist `FOREMAN_TASK_ALLOWLIST:506-516` enforced in `assign_task` handler (`registry/labor.ts:1180` via `foremanCanAssign`) | scheduler runs order | delegated hand preferred; scheduler emits reassignment notice if hand unavailable (handler description `registry/delegation.ts:284`, scheduler qualification callers above) | `postWorkOrderCosts` (`scheduler/index.ts:1865`, called `:2299`) posts fuel/wear/pay once in scheduler, not in delegation helper | ops log + notice | cash via scheduler settlement | SV — pass |
| Effective | spend authority: `withinSpendAuthority` over `delegatedJobCostCents(acres)` = max(5,000c, 1,800c/acre) (`workforce.ts:55-79`); cap `MAX_SPEND_AUTHORITY_CENTS=10,000,000` (`:58`, enforced `:839`); over-limit → `APPROVAL_REQUIRED` (`delegation.ts:703-706`) | `setSpendLimit` via `manage_workforce` | — | scheduler re-checks authority (`scheduler/index.ts:376-380`) | seam persists | code is the observation | proxy is **authority**, not a cash posting — actual job cost settles in scheduler | `engine/workforce.ts#withinSpendAuthority:924-934` | SV — pass with proxy caveat (Stage 7) |
| Settled | idempotent re-delegation to same operator returns state unchanged (`delegation.ts:694-696`) | — | — | `runScheduler` progress/fuel/wear | order status transitions guarded | notice id via `uniqueNoticeId` | once via scheduler | SV — pass |

## Trace

Registry→dispatcher: `delegate_work_order` handler extracts
`workOrderId/workerId/managerId` (camel + snake aliases), passes the live
scheduler qualification predicate, and maps failure codes to enabling tools.
The delegation helper never executes field work — it binds `operatorId` and
queues proposed orders; `runScheduler`/`postWorkOrderCosts` do progress,
fuel, wear, and payroll. That separation is the correct owner split and is
source-verified in both directions (helper has no scheduler import side
effects beyond types; scheduler imports `foremanCanAssignOrder`).

**Stage verdict: Fully functional (source-verified),** with the Stage-7
caveat that the authority proxy must not be read as the settled price.
Runtime not re-probed.
