# Stage 4 — Cover path

**Verdict: GUARDED — the urgency premium is real, priced once per hire, and visible; foreman delegation works while the owner is down.**

## Intent

`lat.md/community-welfare.md#Owner work capacity` says hiring short-notice cover while the owner is unavailable adds a published urgency premium. `lat.md/machinery-labor.md#Hiring, morale, and comp` documents `hireMarketCandidate`, `hireMarketPoolSize`, `hireSurgeMultiplier`, and `resignationRisk`. `lat.md/scheduler.md#Supervisor hierarchy` documents `assign_report`, and `lat.md/tool-catalog.md#Machinery and labor` registers the labor/delegation tools.

## What the code does

- `src/farmbench/tools/registry/labor.ts#URGENCY_HIRE_PREMIUM_CENTS:53` = `5_000`. In `hire_worker` (`:245-255`) the premium is added only when `isOwnerUnavailable(ownerInjury, ownerLifecycle)` is true; `HIRING_COST_CENTS = hiringCostCents(seasonPhase, reliability) + urgencyPremiumCents`, posted to `labor`/`cash` (`:316-332`), deducted from `finance.cashCents` (`:346-349`), and reported in `data.urgencyPremiumCents` (`:355`).
- Base/season pricing comes from `src/farmbench/engine/labour-management.ts#hiringCostCents:614` and `#hireSurgeMultiplier:551`; candidate depth from `#hireMarketPoolSize:556`, `#hireMarketCandidate:654`; `#resignationRisk:40` and `#moraleBand:121` exist as published helpers.
- `src/farmbench/tools/registry/delegation.ts#assign_report:28` and `#verify_task:58` are gated on an employed worker but are callable while the owner is injured (the gate is on `labour.workers`, not owner health). `src/farmbench/engine/delegation.ts#assignReport:156` places a hand under a foreman; `#delegateWorkOrder:435` queues/delegates an order and emits `WORK_ORDER_DELEGATED`.
- `src/farmbench/engine/workforce.ts#setStandingDuty:149` / `#advanceStandingDuties:267` materialise standing duties at Night; `advanceStandingDuties` is called first inside `advanceDelegationNight` (`delegation.ts:235`), preserving the roster result.

## Runtime evidence (seed 1)

`probe3.ts`:

```
HEALTHY hire premium 0  cost 5000
INJURED hire premium 5000  cost 10000  id W-1
obs.owner after hire {...,"alternatives":["assign_task","delegate_work_order","hire_worker"]}
obs.readiness.crew after hire [{"workerId":"W-1",...}]
```

`probe2.ts` scenario A (severity-2 injury, zero crew):

```
A hire_worker1 true OK urgencyPremiumCents 5000 hiringCostCents 10000
   hiringBaseCents 5000 workerId W-1
A blocked@crew1 ... alternatives ["assign_task","delegate_work_order","hire_worker"]
A hire_worker2 true OK urgencyPremiumCents 5000 workerId W-2
A assign_report true OK {"workerId":"W-2","managerId":"W-1"}
A start_work_order true OK {"id":"WO-001",... "status":"proposed"}
A delegate_work_order true OK {"orderId":"WO-001","workerId":"W-2","managerId":"W-1"}
A assign_task true OK {"taskId":"TASK-0-2-1","instructionQuality":"vague",
   "workQuality":"fair","supervisorId":"W-1",...}
A verify_task true OK
```

The premium applies **once per hire** (both `hire_worker` calls while unavailable cost +5000; the healthy baseline cost 5000 with premium 0). This is the natural reading of "short-notice cover costs a premium", but note it is per hired hand, not a single one-time surcharge on the injury event.

## Lock/unlock ledger

- Tools that stay callable while the owner is down: `hire_worker` (no availability predicate), `promote_worker`, `assign_report`, `assign_task`, `delegate_work_order`, `verify_task`, `get_hire_market`, `manage_workforce`, and `get_*` reads in interactive phases.
- The dispatcher's advertised alternatives switch from the owner-only pair to the delegation trio as soon as one hand is employed — measured, not inferred.
- Standing duties advance at Night via the shared owner-only night pass, so cover work is not silently skipped on an owner-only farm that just hired.

## Cross-relevance

- `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md` **S1** notes `hire_worker` is the dispatcher-advertised escape; the current crew-0 branch stops advertising it to a solo agent, which **improves** that finding, but hiring itself remains the only real cover path.
- `agent-readiness-v2/large-crew-multi-foreman-farmer/findings-and-fixes.md` **CF-1/CF-2/CF-4** (FIXED) document that hired hands raise `capacityResourcesForState`, `promote_worker` creates foremen, and `get_hire_market` binds skill — all consistent with the probe: after two hires `readiness.crew` shows a foreman-capable operator and a hand.
- `agent-readiness-v2/large-crew-multi-foreman-farmer/stage-4-delegation.md` confirms `delegate_work_order` converts `proposed → queued`, enforces `APPROVAL_REQUIRED`/`FOREMAN_NOT_AUTHORISED`, and emits `WORK_ORDER_DELEGATED`; the probe exercised the happy path with a foreman manager.
- `agent-readiness/implementation-status.md` Wave C records crew-supervision wiring (`reviewThreshold`, `managerId`) as fixed; the foreman review floor is exercised in stage 5.

**Classification:** guarded. No defect in the cover path itself was found; residual risks are inherited from stage 5 (order cancellation) and stage 6 (permanent tool block).
