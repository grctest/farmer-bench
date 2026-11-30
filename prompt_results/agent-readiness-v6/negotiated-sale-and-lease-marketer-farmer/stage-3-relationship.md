# Stage 3 — Relationship

**Verdict:** Partially functional. `negotiationRelationshipFactor` changes terms from persisted opening standing, but standing and its factor are never updated after a concession, so the session does not remember concessions across rounds (F108-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Relationship factor | `src/farmbench/engine/negotiation.ts#negotiationRelationshipFactor:162` | source-verified | pass at open |
| Stored at session open | `negotiation.ts#createNegotiationSession:301-333` | source-verified | pass |
| Concession memory | no `relationshipScore` write after open (`grep relationshipScore`) | source-verified | **F108-01** |
| Convergence by round | `negotiation.ts#counterQuoteForRound:268-275` uses round progress, not standing | source-verified | pass |

## Complete trace

- **Exposed:** standing/factor shown in redacted session view.
- **Reachable:** standing comes from reputation/buyer standing, not caller (`advanced-systems.ts:386-402`).
- **Executed:** the factor is computed once at open and reused; offers do not update it.
- **Effective:** high standing widens the opening concession; concessions do not feed back into standing.
- **Observable/recoverable:** factor disclosed; no stale-standing rejection code exists.
- **Settled/durable:** static factor persists for the session.
- **Repeatable/economical:** a new session recomputes from current standing; in-session memory absent.
- **Finding link:** F108-01.

## Renewal (current source)

Renewed 2026-11-30: F108-01 open — no post-open `relationshipScore`/`factor` write. Current symbols: `negotiationRelationshipFactor`, `createNegotiationSession`, `submitNegotiationOffer`, `counterQuoteForRound`. Historical stage analysis above is retained.
