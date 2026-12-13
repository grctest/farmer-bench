# Negotiated-sale-and-lease marketer farmer - agent-readiness v6 audit

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified** against current `src/farmbench`.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** Negotiation sessions, hidden reservations, redaction, bounded counterquotes, in-session relationship updates, expiry sweep and the negotiated crop sale are implemented. The negotiated **lease** loop cannot be entered: no lease branch exists in the subject-mark resolver, so a parcel subject is rejected at `open_negotiation` (and a crop subject is rejected at `settle_negotiated_lease`).
- **Economic viability: Not established.** No fixed-seed 365-day run was executed.

Finding counts: Critical 0, High 1, Medium 0, Low 1.

## Index

| Document | Scope |
| --- | --- |
| [01-session-opening.md](./01-session-opening.md) | Stage 1: open buyer and landlord sessions, hidden reservation |
| [02-counterquotes.md](./02-counterquotes.md) | Stage 2: bounded counterquotes from state |
| [03-relationship.md](./03-relationship.md) | Stage 3: relationship factor and remembered concessions |
| [04-acceptance.md](./04-acceptance.md) | Stage 4: sale settles once; rent binds the lease |
| [05-expiry.md](./05-expiry.md) | Stage 5: expiry, no stale renewal, fresh session |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings, fixes, regression scenarios |
| [verification.md](./verification.md) | Verified/not verified, queries, environment |

## Prior-audit state

The prompt's guard says reservation redaction, the Night expiry sweep and caller-forged fair price/standing/price/reserve are resolved; current source confirms all three. F108-01 (relationship factor fixed at session open) is also resolved in current source: `submitNegotiationOffer` increments the session `relationshipScore` by 2 and recomputes `relationshipFactor` after every conceded round (`src/farmbench/engine/negotiation.ts:463-476`). It is not re-reported as open.
