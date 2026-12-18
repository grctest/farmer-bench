# Logistics driver entity audit (`logistics` role) — re-run

**Scope:** one stakeholder only — the `logistics` "Logistics driver" (role string `logistics`, wage band 1700–3000¢/hr), the haul gate (`cdlGateForHaul`, `FARM_CDL_EXEMPT_MILES = 150`, skill ≥ 0.5), the 25-short-ton grain-truck payload, the 15,000 lb Feb–Apr spring-frost axle limit, the 80,000 lb GVW, elevator queue wait, the 5 L fuel reserve, and the explicit rule that per-diem is not simulated. Hired logistics driving is kept strictly distinct from CONTRACTOR hauling (the latter is a `recorded_only` booking that settles cost/standing without moving grain). Workers are working capacity only — no home/off-duty simulation.

**Evidence basis:** source-only. No `bun test`, no check chain, no live model provider, and **no fixed-seed dispatcher probe** (operator-forbidden). Seed label `farmbench-audit-logistics-01` carried from the prior pack as a **historical** label only; it was not executed. Ruleset `standard`; opening scenario "default home-place farm"; horizon 365 days (4 phases/day, 1,460 ticks). Every claim is labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime success is claimed.

## Overall verdict

| Axis | Result |
|---|---|
| Overall | **Partially functional** (source-verified) |
| Technical support | **Partially functional** — the hired driver is created at the published band, paid once, tracked for fatigue/injury/morale/performance, and haul orders bind through engine gates that post freight, settle grain and survive invariants; but three High, one Medium and five Low findings remain. |
| Economic viability | **Not verifiable** from source alone; not inferred from the scripted reference or one seed. Wages, freight, fuel and queue-idle cost are priced and observable, but no fixed-seed 365-day run was probed. |

## Gate crosswalk

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Partial (LOG-02, LOG-04) |
| Executed | Pass with caveat (LOG-01, LOG-05, LOG-06) |
| Effective | Partial (LOG-01, LOG-03, LOG-07) |
| Observable and recoverable | Pass with caveat (LOG-01, LOG-06) |
| Settled and durable | Pass |
| Repeatable and economical | Not verifiable (no runtime probe) |

## Section-3 stage documents (one per stage)

1. [stage-01-identity-and-hire.md](stage-01-identity-and-hire.md) — role string, hire paths, wage band, worker vs contractor
2. [stage-02-assignment-and-conditions.md](stage-02-assignment-and-conditions.md) — best/worst hauls, distance/skill/CDL gate, queue and fuel visibility
3. [stage-03-skills-certifications-training.md](stage-03-skills-certifications-training.md) — skill factor, training, CDL exam, exemption radius
4. [stage-04-scheduling-capacity-queue-fuel.md](stage-04-scheduling-capacity-queue-fuel.md) — capacity, daily shift cap, queue wait, 5 L reserve, Night recovery
5. [stage-05-task-assignment-review-authority.md](stage-05-task-assignment-review-authority.md) — TASK_KIND_SPECS, delegateWorkOrder, verifyTask, rollback
6. [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md) — settleWorkerPay, overtime, penalty, comp, morale/resignation, no per-diem
7. [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md) — rollInjury, workerAvailable, payload/GVW/frost-axle safety gates
8. [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md) — tiers, coach/warn, autonomy, late delivery, failed review
9. [stage-09-duties-and-state-interactions.md](stage-09-duties-and-state-interactions.md) — grain to buyer, freight/shrink, queue, fuel debit, observation
10. [stage-10-failure-modes.md](stage-10-failure-modes.md) — no-show, injury, quit, gate rejection, failed review
11. [stage-11-observation-and-enabling-tool.md](stage-11-observation-and-enabling-tool.md) — observation fields, alerts, next enabling action
12. [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md) — wages/freight/fuel/NAV, invariants, second season, technical vs economic

## Gate-level rollups (retained from the prior pack, refreshed)

[01-exposed.md](01-exposed.md) · [02-reachable.md](02-reachable.md) · [03-executed.md](03-executed.md) · [04-effective.md](04-effective.md) · [05-observable-recoverable.md](05-observable-recoverable.md) · [06-settled-durable.md](06-settled-durable.md) · [07-repeatable-economical.md](07-repeatable-economical.md)

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings (LOG-01..LOG-09), exact file/symbol fixes, positive and negative regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — what was checked, what was not run, evidence-class ledger.

**Top findings:** LOG-01 (all haul weight gates use 56 lb/bu for every crop), LOG-02 (CDL requirement unreachable in normal play), LOG-04 (`logistics` role has no dedicated capability; real haul gate is 0.6 `machine_operator` specialty).
