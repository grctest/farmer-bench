# Stage 4 - Incident response

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `open_incident`, `respond_to_incident`, `get_incident_status`.
Engine: `INCIDENT_PLAYBOOKS`, `openIncident`, `respondToIncident`,
`advanceIncidentsNight`, `incidentAlerts`
(`src/farmbench/engine/emergency-response.ts`).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | three entries registered once, phases as declared | `tools/registry/emergency-response.ts:23,47,100` | source-verified |
| Reachable | Pass | a playbook is looked up by kind (`UNKNOWN_ID` otherwise); incident cap `MAX_INCIDENTS` returns `RECORD_CAP_EXCEEDED` | `emergency-response.ts:361-391` | source-verified |
| Executed | Pass | each playbook action is validated against the playbook (`VALIDATION_ERROR`), duplicates refused (`PRECONDITION_FAILED`), and the action cap enforced | `emergency-response.ts:440-462` | source-verified |
| Settled | Pass | each action charges once through a ledger once key (`incidentResponseOnceKey`); a dropped record heals from the journal instead of double charging; late response after escalation costs 1.5x | `emergency-response.ts:428-520` | source-verified |
| Effective | Pass | actions apply real asset effects (`applyPlaybookAssetEffect`) and mark the incident `contained` when every playbook action is done | `emergency-response.ts:493-545` | source-verified |
| Effective | Pass | unmitigated loss posts once per deadline key at Night, with containment reducing the loss up to 75% and event compounding up to 2x; capped at `MAX_UNMITIGATED_LOSSES = 4` | `emergency-response.ts:166,607-731` | source-verified |
| Observable | Partial | `get_incident_status` returns raw incident records (loss count, last loss day, deadline keys) and containment rate, but the alert message exposes neither the loss count nor the next loss deadline (F16-02) | `emergency-response.ts:734-786`; `tools/registry/emergency-response.ts:100-120` | source-verified |
| Recoverable | Pass | a response is accepted on an escalated incident (at 1.5x) and returns it to `open`/`contained`, so escalation is not a dead end | `emergency-response.ts:450-499` | source-verified |

## F16-02 current status

Prior finding: "advanceIncidentsNight charges one unmitigated loss then
escalates, so later-night recurrence is not observable."

Current source: recurrence is charged every `deadlineDays` beyond the last
loss until four losses, and `lossCount`/`lastLossDay`/`lossDeadlineKeys` are
persisted and returned by `get_incident_status`. What remains is that
`incidentAlerts` reports only the original `openedDay + deadlineDays` and no
loss count, so an agent reading alerts alone cannot time the next charge.
Kept **Low** with that narrower statement.
