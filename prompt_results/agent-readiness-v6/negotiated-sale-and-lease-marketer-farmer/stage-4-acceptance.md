# Stage 4 — Acceptance

**Verdict:** Fully functional. An agreed crop price settles the sale once and an agreed lease rent binds the lease with notices and a unique id; both consume the persisted agreed offer.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Agreed price read | `src/farmbench/engine/negotiation.ts#negotiationAgreedPriceCents:487` | source-verified | pass |
| Crop sale settlement | `tools/registry/advanced-systems.ts:562-600` (`subjectKind: 'output'` guard) | source-verified | pass |
| Lease rent settlement | `tools/registry/leases.ts:407-425` (`subjectKind: 'lease'` guard) | source-verified | pass |
| One-time guard | `session.note === 'settled'` → `ALREADY_SETTLED` | source-verified | pass |

## Complete trace

- **Exposed:** settlement tools registered once; domain guards reject wrong subject kind.
- **Reachable:** requires accepted session, an existing lot/parcel and positive quantity.
- **Executed:** agreed price (not caller price) drives the sale; rent offer drives the lease with notices and unique id.
- **Effective:** settlement consumes the persisted agreed offer; `INVENTORY_SHORT`/`UNKNOWN_PARCEL` guard paths fail safely.
- **Observable/recoverable:** specific codes (`PRECONDITION_FAILED`, `ALREADY_SETTLED`) and enabling re-session tool.
- **Settled/durable:** `note: 'settled'` persists; one settlement per session.
- **Repeatable/economical:** a second sale needs a new session/lot.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `negotiationRelationshipFactor`, `createNegotiationSession`, `submitNegotiationOffer`, `counterQuoteForRound`. Historical stage analysis above is retained.
