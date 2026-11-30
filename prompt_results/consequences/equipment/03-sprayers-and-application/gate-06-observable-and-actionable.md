# Gate 06 — observable-and-actionable

Observable and actionable — status tools, observations and alerts disclose cause, severity, affected entities, deadlines and enabling recovery actions before irreversible loss where the design intends warning.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Status/observation tools surface label, hygiene, calibration, service and work-window state | observe/alert tool surface |
| Registration/availability predicate | Unregistered sprayer returns NOT_FOUND with `enablingTool: manage_sprayer register` | `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` |
| Handler | Alert builders read residue, contamination, calibration, service and window state | `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` |
| Engine mutation | Read-only; refusal codes block before state change | `src/farmbench/engine/application-constraints.ts#LABEL_VIOLATION_CODE`; `#tankMixIncompatible`; `#firstTankMixConflict` |
| Scheduler/Night caller | Alerts evaluated on tick/scheduling so the agent can act before the window closes | `src/farmbench/engine/work-windows.ts#workWindowGate` |
| Persisted state | Cause, severity, affected ids and deadline persisted in observation payloads | observation payload state |
| Observation/alert | Earliest alerts: label refusal, changeover reason, calibration/service due, REI/PHI, drift/setback | `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason`; `#sprayerHygieneAlerts` |
| Recovery action | Every alert names an enabling tool (manage_sprayer/calibrate/repair) in time | `enablingTool` fields |
| Buyer/disposal gate | Pre-sale grade warnings derive from the same residue/contamination truth | sale-gate observations |
| Ledger/NAV settlement | Observations post no ledger entries (no advisory-as-mutation) | read-only invariant |

Verdict: Partially functional

Evidence class: source-verified
