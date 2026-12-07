# Stage 5: Illegal transitions

Are off-list transitions refused as domain errors rather than crashes?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Any illegal operation tool |
| Reachable | Yes | Registry dispatch |
| Executed | Yes | `assertTransition` |
| Effective | Yes | Throws typed domain error |
| Observable | Yes | Envelope code `LIMIT_REACHED` |
| Settled | Yes | No state change |
| Repeatable | Yes | Deterministic |

## Trace

- Throw: `assertTransition` throws `FarmBenchError('LIMIT_REACHED', 'invalid work order
  transition: X -> Y')` (`src/farmbench/engine/scheduler/work-orders.ts:1717-1724`).
- Classification: `classifyToolError` maps `FarmBenchError` to its own code with
  `harness: false` (`src/farmbench/tools/tool-codes.ts:942-955`), so it surfaces as a domain
  rejection, not a harness fault.
- Dispatcher: the handler exception is wrapped into a rejected envelope with that code
  (`src/farmbench/runner/dispatcher.ts:1455-1474`).
- Note: the code `LIMIT_REACHED` is a generic limit code rather than a dedicated invalid-
  transition code; the message carries the detail (LOW F03-3 consideration, folded into
  findings notes).
- Source symbol: `assertTransition` (`work-orders.ts:1717`).
- Evidence class: source-verified.

## Verdict

Functional. Illegal transitions are clean typed domain errors. The prompt's suspicion that
`assertTransition` throws `TypeError` no longer holds; the current throw is `FarmBenchError`.
