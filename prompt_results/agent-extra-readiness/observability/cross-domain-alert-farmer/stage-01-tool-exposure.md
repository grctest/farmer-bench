# Stage 1 — Tool exposure

Is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_observation` is a registry read-only tool (tools/registry/observe.ts) |
| Reachable | Pass | dispatcher builds observation each round (observe.ts:2931) |
| Executed | Not re-probed | no probe authorized |
| Effective | Pass (source) | `Observation.alerts` published (observe.ts:3511-3519) |
| Observable/recoverable | Pass | alerts carry `enablingTool` |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | cached per state identity |

- Tool/schema: `get_observation` read-only; `mode:'delta'` supported (runner-internals.md:13).
- Handler: `buildObservation` → `buildObservationContext`/`buildObservationTail` (observe.ts:2936-2937).
- Source symbol: `src/farmbench/engine/observe.ts#buildObservation`.
- Evidence class: source-verified.
