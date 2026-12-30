# Negative probe

## Scope

Assign an unqualified or fatigued operator; does the order stay queued, not bound?

## Verification

Probes: `probes/probe-gates.seed1.ts|out`, `probes/probe-queue.seed1.ts|out`, `probes/probe-limits.seed1.ts|out`.

## What the probes showed (seed 1)

| Probe | Setup | Observed result |
|---|---|---|
| Unqualified worker | `machine_operator` without `equipment_training`; `activate_work_order` | `REGULATORY_BLOCK` (`required: equipment_training`, `enablingTool: manage_workforce`); order stayed `proposed`; dispatch tick did not bind that worker (bound the qualified owner) |
| Fatigued worker | `fatigue = 90`; `activate_work_order` | `OPERATOR_EXHAUSTED` (`enablingTool: rest_worker`); order stayed `proposed`; dispatch tick did not bind that worker |
| Fatigued owner, no qualified hand | owner `fatigue = 90`; queued order | dispatch tick left the order `queued` with `operatorId: "W-owner"`; `progressPct: 0`; no binding to the exhausted owner |
| Active order + bound hand | bound `W-1` then `fatigue = 90`; scheduler tick | order paused (`paused_operator`) with `pausedReason: "operator_exhausted"`; `progressPct: 0` |
| Unqualified spray order in a pressured queue | owner fatigued, `WO-SPRAY` priority 5, no spray certs; `WO-TILL` priority 0 | spray order stayed `queued` with `operatorId: null`; eligible till order bound `W-TILL` |
| Night, no lighting | queued ordered at day 200 night; `fieldHours: 0` | order stayed `queued` with `operatorId: null` |

## What works

- An unqualified or exhausted operator is rejected before any state mutation happens.
- The scheduler does not bind an ineligible assigned operator and does not fall back to it; it either finds another qualified operator or leaves the order queued.
- When an already-active operator becomes exhausted, the next tick pauses the order instead of settling work at nameplate rate.

## What is missing

- The dispatcher does not emit a dedicated notice naming the rejected hand's missing qualification in every case; the agent sees a generic `CAPACITY_SHORTFALL` when no eligible hand exists. This is a usability gap, not a bypass.
- The fallback to another qualified operator (e.g. bound owner in the unqualified-hires probe) is intentional but can surprise an agent that explicitly named a worker on the order; check `WORK_ORDER_REASSIGNED` notices / `get_observation.workOrders.operatorId`.

## Verdict

**Works.** The negative probe passes: unqualified and fatigued operators do not bind an order.

