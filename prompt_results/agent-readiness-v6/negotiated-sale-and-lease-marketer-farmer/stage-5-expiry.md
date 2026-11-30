# Stage 5 — Expiry

**Verdict:** Fully functional. An expired session cannot set a stale price or renew a lease; expiry is swept at Night and every offer/settlement gate fails closed.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Night expiry sweep | `src/farmbench/engine/negotiation.ts#expireNegotiationSessions:506`; caller `financial-lifecycle.ts:211` | source-verified | pass |
| Offer expiry guard | `negotiation.ts#submitNegotiationOffer:380-385` → `EXPIRED` | source-verified | pass |
| Settlement precondition | `advanced-systems.ts:563-569`; `leases.ts:408-414` (`PRECONDITION_FAILED`) | source-verified | pass |

## Complete trace

- **Exposed:** session status disclosed in redacted view.
- **Reachable:** fresh session is the enabling tool when a session is `expired`/`refused`.
- **Executed:** date comparison uses `expiresYearIndex`/`expiresDay`; stale sessions are marked expired.
- **Effective:** `negotiationAcceptedOffer` returns null for non-accepted sessions, blocking settlement from a stale quote.
- **Observable/recoverable:** specific `EXPIRED`/`REFUSED` codes; fresh session enabling path.
- **Settled/durable:** expiry status persists across ticks/year boundary.
- **Repeatable/economical:** a new session resets rounds/cap.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `negotiationRelationshipFactor`, `createNegotiationSession`, `submitNegotiationOffer`, `counterQuoteForRound`. Historical stage analysis above is retained.
