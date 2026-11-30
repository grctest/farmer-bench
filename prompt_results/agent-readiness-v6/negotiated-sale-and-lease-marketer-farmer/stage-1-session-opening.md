# Stage 1 — Session opening

**Verdict:** Fully functional. Buyer and landlord sessions open from catalog profiles and the shared seed with a hidden reservation price that the provider response redacts.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Hidden seeded reservation | `src/farmbench/engine/negotiation.ts#seededReservationPriceCents:181`, `#createNegotiationSession:280` | source-verified | pass |
| State-derived standing | `tools/registry/advanced-systems.ts:386-388` (`getReputationScore`/`getBuyerStanding`) | source-verified | pass |
| Caller standing/price ignored | `advanced-systems.ts:389-402` (`ignoredArgs`) | source-verified | pass |
| Redaction | `tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions:8` | source-verified | pass |
| Tool exposure | `advanced-systems.ts#negotiationToolEntries:2100` (domain filter) | source-verified | pass |

## Complete trace

- **Exposed:** negotiation tools are one domain-filtered view; no shadow session registry.
- **Reachable:** requires a catalog profile, a real counterparty and state-derived fair price/standing.
- **Executed:** `createNegotiationSession` seeds reservation, expiry and round cap; caller price/standing are ignored and reported.
- **Effective:** the hidden reservation governs acceptance; no tool response contains it.
- **Observable/recoverable:** redacted session view discloses window, max rounds and status; enabling tool for settlement.
- **Settled/durable:** session persists in `state.negotiation.sessions`.
- **Repeatable/economical:** a fresh session needs a new id; no free re-open of a settled session.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `negotiationRelationshipFactor`, `createNegotiationSession`, `submitNegotiationOffer`, `counterQuoteForRound`. Historical stage analysis above is retained.
