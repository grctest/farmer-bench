# Stage 5 — Expiry

An expired session is supposed to be unable to renew a lease or set a price from a stale quote, with a fresh session as the enabling tool.

Verdict: **Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `reopen_negotiation` (`src/farmbench/tools/registry/leases.ts:650-...`). | source-verified |
| Executed | `submitNegotiationOffer` rejects a non-open session (`REFUSED`) and an expired window (`EXPIRED`, sets status expired) (`negotiation.ts:377-385`). | source-verified |
| Night sweep | `expireNegotiationSessions` called at `src/farmbench/engine/financial-lifecycle.ts:211` (import `:18`). | source-verified |
| Effective | Settlement tools require an accepted offer (`advanced-systems.ts:585-592`, `leases.ts:540-547`); an expired session has status `expired`, so no stale price settles. | source-verified |
| Recovery | Reopen re-anchors window and clears offers (`negotiation.ts:493-551`); settled sessions cannot reopen (`:509-513`). | source-verified |
| Durable | Expiry status persisted on the session; expiry date `expiresYearIndex`/`expiresDay` (`negotiation.ts:296-300`). | source-verified |

## Trace

- Tool/action: offer submission after expiry; `reopen_negotiation`.
- Scheduler/Night: financial lifecycle Night sweep.
- Engine mutation: status `expired`; reopened session resets `offers: []`.
- Observation: `EXPIRED` / `REFUSED` codes.
- Source symbols: `negotiation.ts#expireNegotiationSession`, `negotiation.ts#expireNegotiationSessions`, `negotiation.ts#reopenNegotiationSession`.
- Evidence class: source-verified.
