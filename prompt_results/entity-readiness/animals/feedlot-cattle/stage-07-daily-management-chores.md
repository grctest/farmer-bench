# Stage 7 — Daily management chores

**Verdict: mostly functional (source-verified); FF-F4.** Feed/water/clean chores and capacity binding live; no dedicated `pen_cleaning` id.

| Claim | Evidence | Source |
|---|---|---|
| `CARE_TASK_SPECS` feed/water/clean | source-verified | `care.ts:54-135` |
| Scheduler/Night via tick | source-verified | `labor-system.ts`, `livestock-detail-tick.ts` |
| Claim-once / observable due state | source-verified | care claim guards |
| `pen_cleaning` routine | **gap** | FF-F4 |

No runtime probe.
