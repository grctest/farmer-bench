# Stage 6 — Late-activating seams

Confirm a critical alert from a domain that activates late still reaches the merged list.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `domainObservationAlerts` (observe-alerts.ts:2631) |
| Reachable | Pass | called unconditionally (observe.ts:3514) |
| Executed | Not re-probed | — |
| Effective | Pass (source) | no activation gate around the call |
| Observable/recoverable | Pass | alerts sorted into the merged list |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | deterministic |

- Because the aggregator is always invoked, a late domain's alert is merged as soon as its feed returns it; it is not gated by an "activated" flag.
- The prompt cap (F06-3) is the only place a late critical could be demoted to a summary line.
- Source symbol: `src/farmbench/engine/observe.ts#buildObservation`.
- Evidence class: source-verified.
