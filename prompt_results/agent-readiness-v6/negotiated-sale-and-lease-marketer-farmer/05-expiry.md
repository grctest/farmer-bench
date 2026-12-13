# Stage 5 - Expiry

An expired session must not renew a lease or set a price from a stale quote, and a fresh session must be the enabling tool.

## Trace

- **Exposed.** `reopen_negotiation` (`leases.ts`), `get_negotiation_status`, and the Night sweep `expireNegotiationSessions` in `financial-lifecycle.ts`.
- **Reachable.** The sweep runs every Night over `state.negotiation.sessions`, marking `open` sessions expired past `expiresYearIndex/Day` and pushing a `NOTICE-NEGOTIATION-EXPIRED-<session>` notice. `reopen_negotiation` accepts only `expired|refused|withdrawn` sessions that are not settled.
- **Executed.** `reopenNegotiationSession` re-anchors the offer window from the reopen date, re-seeds the reservation from the new day (so repeated reopens cannot bisect the hidden threshold), clears offers and keeps the relationship score.
- **Effective.** Settlement requires an accepted offer, and an expired session has no accepted offer, so an expired quote cannot settle or bind. A settled session cannot be reopened.
- **Observable.** The expiry notice names the session; reopen returns the fresh redacted session; stale ids return `UNKNOWN_SESSION` or a `PRECONDITION_FAILED` with status.
- **Settled.** No cash on expiry or reopen.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sweep | - | `expireNegotiationSessions` | status expired | `financial-lifecycle.ts` | sessions | [[src/farmbench/engine/negotiation.ts#expireNegotiationSessions]] | source-verified |
| Notice | - | financial lifecycle | notice | Night | notices | [[src/farmbench/engine/financial-lifecycle.ts]] | source-verified |
| Reopen | `reopen_negotiation` | `reopenNegotiationSession` | re-anchor, re-seed | - | session | [[src/farmbench/engine/negotiation.ts#reopenNegotiationSession]] | source-verified |
| Stale settle | settle tools | handlers | refusal via no accepted offer | - | - | [[src/farmbench/tools/registry/leases.ts]] | source-verified |

## Findings in this stage

- **NEG-02 (Low):** expiry covers only `open` sessions. An accepted session stays accepted indefinitely, so the freshness guarantee is not enforced between acceptance and settlement (see 04-acceptance).

## Result

**Fully functional for open sessions; one Low freshness gap after acceptance.** Not runtime-probed.
