# Stage 5 — Harness replacement

Replacing a real archived `harness_error` attempt: is the original seed and
evidence retained?

## Evidence matrix

| Question | Answer | Source |
|---|---|---|
| Rejects non-harness failure? | Yes | `src/farmbench/season/manager.ts:284-291` |
| Requires an archive first? | Yes | `src/farmbench/season/manager.ts:292-296` |
| Reuses original seed? | Yes, copies `seed`/`baseSeed`/`seedIndex`/`runNumber` | `src/farmbench/season/manager.ts:313-327` |
| Links replacement? | `replacementOfRunId: failedRunId` | `src/farmbench/season/manager.ts:326` |
| Rejects double replacement? | Yes | `src/farmbench/season/manager.ts:297-310` |
| Publicly exposed? | Yes via `ops-season.ts` | `src/farmbench/public/ops-season.ts:47` |
| CLI caller? | **None found** (only tests + barrel) |  |

## Trace

- Tool/schema: `SeasonModelAttempt[]`.
- Registration/availability: public season facet.
- Handler: `replaceHarnessFailedAttempt` (`manager.ts:276`).
- Engine mutation: none (season manifest state).
- Scheduler/Night caller: none.
- Persisted state/invariants: original attempt gains `replacedByRunId`, new attempt
  declared with `replacementOfRunId`.
- Observation/alert: returned attempts list.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt`.
- Evidence class: source-verified.

Verdict: **Partially functional**: correct and public, but no command invokes it,
so an operator cannot exercise it from the CLI. See F16-4.
