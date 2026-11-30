# Gate 06 — observable-and-actionable

Observable and actionable — status tools, observations and alerts disclose cause, severity, affected entities, deadlines and enabling recovery actions before irreversible loss where the design intends warning.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observe/status tools for harvest window, moisture, tank, calibration/service, rock, storage heating | observation tools |
| Registration/availability predicate | Full-tank predicate blocks further harvest before unload | machine-capability tank-full gate (`grainTankBu >= grainTankCapacityBu`) |
| Handler | Alert builders read field/lodging/moisture/tank/repair state | harvest alert builders |
| Engine mutation | Read-only; mismatch refusal code blocks before mutation | IMPLEMENT_INCOMPATIBLE-class refusal path |
| Scheduler/Night caller | Alerts evaluated before irreversible loss windows close | pre-loss timing |
| Persisted state | Cause/severity/ids/deadline in alert payloads | alert payload state |
| Observation/alert | Earliest: header mismatch, rotor/crack risk, rock, full tank, wet grain, heating | harvest alert set |
| Recovery action | Each alert names enabling tool (reconfigure/unload/repair/dry) | `enablingTool` fields |
| Buyer/disposal gate | Pre-sale quality warnings from same lot truth | valuation warnings |
| Ledger/NAV settlement | Observations post no ledger entries | read-only invariant |

Verdict: Partially functional

Evidence class: source-verified
