# Stage 6 - Observation and alerts

Verdict: **Fully functional** (source-verified; LB-05 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Scouting | Active releases, targets, days remaining, suppression | `beneficialReleases: activeBeneficialReleaseView(field, clock)` in the `scout_field` result | `src/farmbench/tools/registry/field-work.ts` (993); `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (250-279) |
| Next tool | Enabling tool disclosed | Each view row carries `enablingTool: 'release_beneficials'` | `beneficials.ts` (276) |
| Catalogue | Static profiles discoverable | `catalogues.beneficials` with targets, efficacy, cost, persistence and `enablingTool` | `src/farmbench/engine/observe.ts` (321-328) |
| Observation tail | Field status carries releases | `beneficialReleases` in the field observation block, same window predicate as settlement | `src/farmbench/engine/observe-alerts.ts` (3447) |
| Expiry alert | Proactive notice | None: `daysRemaining` is disclosed, but no alert fires on expiry | `observe-alerts.ts` (no beneficial alert; only the field block) |
| Hidden release | No state hidden | The view filters one shared predicate; expired releases are omitted rather than shown stale | `beneficials.ts` (261-278) |

## Trace

`scout_field` -> `activeBeneficialReleaseView` -> row `{ id, beneficialId, targetPestIds, daysRemaining, suppression, enablingTool }`. The observation tail publishes the same projection per field, and the static catalogue is available even before any release, so an agent can price and target the release from observation alone. `daysRemaining` is `max(0, untilDay - day)`, so the last active day reads 0 rather than 1.

## Findings

### LB-05 - No expiry alert; disclosure is poll-only (Low)

- Severity: Low (agent friction). Evidence class: source-verified.
- Where: `src/farmbench/engine/observe-alerts.ts` (field block at 3447; no beneficial alert); `src/farmbench/engine/beneficials.ts` (271).
- Why: the agent only sees expiry by re-scouting each field; a release can lapse silently between scouting calls, and `daysRemaining: 0` is ambiguous between "last day" and "expired".
- Fix: add a low-priority alert when an active release has <= 3 days remaining and a distinct code when it expired since the last read; publish `daysRemaining` as `untilDay - day + 1` while active.
- Positive regression: release with one day left -> alert with `enablingTool: 'release_beneficials'`.
- Negative regression: no releases -> no alert; an expired release -> no active alert row.

## Regression scenarios

- Positive: release then scout -> one row with the correct target, suppression 0.65 and positive days remaining.
- Negative: scout a field with no release -> empty array, not a phantom row.
