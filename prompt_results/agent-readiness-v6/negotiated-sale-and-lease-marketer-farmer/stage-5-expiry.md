# Stage 5 - Expiry

Goal: an expired session cannot renew a lease or set a price from a stale quote, and a fresh session is the enabling tool.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | expiry sweep in the Night financial lifecycle (`expireNegotiationSessions`, financial-lifecycle) |
| Reachable | pass | any open session past its window |
| Executed | pass | `expireNegotiationSession` marks `open` + expired as `expired` (`src/farmbench/engine/negotiation.ts:608-617`) |
| Effective | **partial** | only `open` sessions expire (`if (session.status !== 'open' || !isExpired(...)) return session;`), so an `accepted` session keeps its agreed price forever and can be settled from a stale quote | source-verified |
| Observable / recoverable | pass | status readout; fresh session available | committed-artifact |
| Settled / durable | pass | expiry persisted | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/negotiation.ts#expireNegotiationSession` (608), `#expireNegotiationSessions` (620), `#isExpired` (373).

## Findings

- **NEG-02 (Low)** accepted sessions never go stale before settlement.
