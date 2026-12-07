# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the gate holds, or is it
cosmetic?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Rejection codes in transcript |
| Reachable | Yes | Night occurs every day |
| Executed | Yes (source) | Gate evaluated each Night call |
| Effective | Yes | No state change on rejection |
| Observable | Yes | `PHASE_NOT_ALLOWED` + `errorCodeCounts` |
| Settled | Yes | Transcript/persistence |
| Repeatable | Yes | Deterministic |

## Trace

- Telemetry: transcript entries record `errorCode` (`dispatcher.ts:976-982`), aggregated by
  `sessionOperatorTelemetry` into `errorCodeCounts` (`dispatcher.ts:578-630`).
- Settlement: a rejected Night call performs no commit; `stateHash`/`navCents` are unchanged
  because `session.run.state` is not reassigned on the rejection path.
- Evidence class: source-verified; **runtime not re-probed**. A fixed-seed year would need an
  authorized dispatcher probe to count Night rejections vs successes.

## Verdict

Partial. The gate's outcome is observable and non-settling in code, but no fixed-seed run was
executed to demonstrate it over 365 days. The dry-run and tool-list gaps (F02-1, F02-2) would
also show up in such evidence as false refusals / misleading availability.
