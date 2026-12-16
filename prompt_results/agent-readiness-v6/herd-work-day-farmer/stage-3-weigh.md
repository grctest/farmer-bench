# Stage 3 - Weigh sessions

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_herd_work action=weigh {sessionId}` registered once. |
| Reachable | pass | Requires an open weigh session and a qualified operator. |
| Executed | pass | `src/farmbench/engine/herd-work.ts#runWeighSession` draws a seeded reading, updates `avgWeightKg`, and completes the session once. |
| Effective | pass | Species cull weights come from `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG` (resolved HW-05), so an unweighed herd uses a species fallback and the session cannot inflate book value.
| Observable / recoverable | pass | Completion is one-time; a repeat returns a rejection. |
| Settled / durable | pass | Weight persists; cost was posted at booking. |
| Repeatable / economical | pass | New sessions can be booked next cycle. |

## Trace

- Tool: `manage_herd_work {action:'weigh', sessionId}`.
- Engine: `runWeighSession`, `DEFAULT_CULL_WEIGHT_KG`.
- Night caller: herd tick reads weight for condition.
- Persisted state: herd average weight, session complete flag.
- Observation/alert: status.
- Ledger/NAV: herd value via weight.
- Exact symbols as above.

## Notes

No defect found; no caller weight argument can invent performance.
