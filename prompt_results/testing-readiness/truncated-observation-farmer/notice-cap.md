# Notice cap

**Docs:** `lat.md/remediation-state.md#Agent observability`. **Source:** `providers/prompt.ts:483-489`, `engine/observe-views.ts#MAX_OBSERVED_NOTICES:17`, `engine/observe-views.ts:3024-3043`. Evidence `S`.

## Intended behaviour

The 25-notice prompt cap should prioritise severity, so a critical notice is not lost behind low-value ones.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| More than 25 notices | `prompt.ts:483-489` returns `value.notices.slice(-25)` — newest-first, no severity sort, no `noticesDropped` count — **F-1** | gap |
| Observation layer | `buildObservation` caps at 100 and keeps actionable notices (those with `enablingTool`) first, then passive (`observe-views.ts:3024-3043`); still newest-within-class, not severity-ranked `S` | partial mitigation |
| Documented contract | `lat.md/remediation-state.md#Agent observability` explicitly says "Notices are capped at the newest 25", so this is a spec/prompt divergence to decide, not a hidden parser bug `S` | note |

## Verdict

**GAP — F-1 (Medium).** The actionable-first observation cap partially mitigates reachability, but the prompt's own 25-notice cut is insertion-ordered.
