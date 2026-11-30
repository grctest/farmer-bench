# Gate 06 — observable-and-actionable

Observable and actionable — status tools, observations and alerts disclose cause, severity, affected entities, deadlines and enabling recovery actions before irreversible loss where the design intends warning.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Status tools for load gate, fuel/service/calibration, delivery, lot quality, elevator, roads | observation tools |
| Registration/availability predicate | Payload/GVW/axle/CDL/booking predicates refuse with cause + enabling tool before dispatch | `haulLoadGate` + CDL/roadside gate |
| Handler | Alert builders read truck/order/lot/road state | haul alert builders |
| Engine mutation | Read-only; refusals block before mutation | refusal-before-mutation |
| Scheduler/Night caller | Alerts evaluated in time to split/wait/rebook before spoilage or penalty locks | pre-loss timing |
| Persisted state | Cause/severity/ids/deadline in load-gate and delivery payloads | alert payload state |
| Observation/alert | Earliest: overload/axle/frost/CDL refusal, fuel/repair due, delivery delay, lot-quality, elevator receipt | haul alert set |
| Recovery action | Each alert names enabling tool (split/wait/repair/rebook/second-truck) | `enablingTool` fields |
| Buyer/disposal gate | Pre-sale provenance/quality warnings from same receipt truth | valuation warnings |
| Ledger/NAV settlement | Observations post no ledger entries | read-only invariant |

Verdict: Partially functional

Evidence class: source-verified
