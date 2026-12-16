# Stage 1 - Orientation (intercrop status, field status, herd status)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_intercrop_status` (`src/farmbench/tools/registry/intercropping.ts:135`), `get_field_status`, `get_herd_status` registered once. |
| Reachable | pass | Read-only, phase `*`. |
| Executed | pass | Status projects companion id/age, forage, N credit, rest days and parasite load per field from persisted state. |
| Effective | pass | Grazing history, rest and termination eligibility come from `intercrop.grazing`/`coverGrazingPaddock`; feed reserves from the herd. |
| Observable / recoverable | pass | `intercropAlerts` names `terminate_intercrop`, `get_intercrop_status` or `buy_livestock`; `fieldDecisionProjection` emits `field:*:cover_ready` with `requires terminate_intercrop` (resolved M-60-1). |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools as above.
- Engine reads: `intercropAlerts`, `coverTerminationReady`, `intercropFactor`.
- Persisted state: `field.intercrop`, `field.forageKgHa`, `coverGrazingPaddock`.
- Observation/alert: `fieldDecisionProjection`, `salesAlertEnablingTool`.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

The count-only readout concern (F-60-04) does not reproduce at `get_intercrop_status`: it now publishes per-field forage, rest and parasite detail. See findings.
