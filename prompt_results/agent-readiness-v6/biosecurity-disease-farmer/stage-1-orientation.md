# Stage 1 - Orientation (herd status, movements, inspect, standstill status)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_herd_status`, `get_livestock_movements`, `manage_livestock {inspect, standstill_status, standstill}` each registered once. |
| Reachable | pass | Read-only (standstill ordering is `M/A/E`). |
| Executed | pass | `src/farmbench/engine/livestock-reportable.ts#standstillStatus` publishes active/pathogen/days/zone radii; movement records read from the capped ring. |
| Effective | pass | Disease, quarantine, arrival standstill, certificate and withdrawal fields are consistent state reads. |
| Observable / recoverable | pass | Status names the containment action (report, order standstill, movement permit). |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools as above.
- Engine reads: `standstillStatus`, `herdQuarantined`, `certificateForHerd`.
- Night caller: n/a.
- Persisted state: `herd.disease`, movements.
- Observation/alert: herd decision projection.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found.
