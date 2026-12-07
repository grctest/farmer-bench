# Gate 6 — Observable and actionable

**Verdict: pass.**

Damage, enabling recovery, cost and deadline are disclosed before the recovery window closes.

| Field | Trace |
|---|---|
| Public tool/action and schema | read/status tools; the recovery tools themselves |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `observe.ts#buildObservation`; `observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines` |
| Scheduler/Night caller | observation from persisted state |
| Persisted state | held lots, out-of-service machines, contaminated fields |
| Observation/alert | withdrawal countdown, shop ready/replacement cover, residue refusal with `enablingTool: 'manage_sprayer clean'`, block alerts |
| Recovery action | the named tool resolves in the registry |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/sprayer-hygiene.ts` `SprayResidueRefusal.enablingTool` |
| Evidence class | source-verified |

Notes: the residue refusal carries a single resolving tool across every outlet, so the hint is not dead.
