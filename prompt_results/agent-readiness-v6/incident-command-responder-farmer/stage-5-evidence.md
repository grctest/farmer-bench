# Stage 5 - Evidence

`scoreEventResponse` is advisory-only unless a matching ledger or state mutation is proven.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Score is computed | Pass | [[src/farmbench/engine/events.ts#scoreEventResponse]] returns 0..1 from severity/stage/response (`1376-1393`) |
| Score mutates state | **No** | The score is only returned in tool data (`emergency-response.ts:72-92`); no ledger or state field consumes it |
| Response action mutates state | Pass | Costs and asset effects are real (stage 3) |
| Honest labelling | Partial | `responseBasis: 'event'` whenever severity is defined, even though the score has no effect; `ADVISORY_ONLY` is used only when severity is missing (`88-92`) |
| Deadline disclosure | Partial | `deadlineDay = clock.day + deadlineDays` ignores year wrap (`410`, `511`, `676`) |

## Trace

- Tool: `respond_to_incident` returns `responseScore`/`responseBasis`.
- Engine: no downstream reader of the score.
- Source symbol: [[src/farmbench/engine/events.ts#scoreEventResponse]]. Evidence class: **source-verified**.

The response *action* has real consequences; the response *grade* is advisory (F113-02).
