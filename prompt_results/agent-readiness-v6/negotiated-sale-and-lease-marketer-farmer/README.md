# Negotiated-sale-and-lease marketer farmer - readiness audit

**Overall verdict: Partially functional**

- **Technical support:** the negotiation engine is real for crop sales - seeded hidden reservations, bounded counterquotes, relationship factors, public redaction of reservation prices, accepted prices clamped to 0.5x-2x the engine mark, and Night expiry of open sessions. The lease half is not reachable: `catalogSubjectMarkCents` has no `lease` branch, so a lease subject gets no engine mark and session opening fails. Accepted sessions also never expire.
- **Economic result:** **not established**. No fixed-seed negotiated-sale-and-lease margin; the mixed reference is unprofitable on seeds 1-3.

Context: `realism_v1`, opening `standard`, 365 days. No dispatcher probe authorized - **not re-probed**.

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Session opening | [stage-1-session-opening.md](stage-1-session-opening.md) | Partially functional |
| 2 | Counterquotes | [stage-2-counterquotes.md](stage-2-counterquotes.md) | Fully functional |
| 3 | Relationship | [stage-3-relationship.md](stage-3-relationship.md) | Fully functional |
| 4 | Acceptance | [stage-4-acceptance.md](stage-4-acceptance.md) | Partially functional |
| 5 | Expiry | [stage-5-expiry.md](stage-5-expiry.md) | Partially functional |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
