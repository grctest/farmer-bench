# Findings and fixes — negotiated-sale-and-lease marketer farmer

Fully re-derived from current source at HEAD `b170eff` on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified** unless labelled otherwise.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F108-01 | Medium | 3 | Relationship does not remember concessions. `negotiationRelationshipFactor` is computed once in `createNegotiationSession` and stored on the session; `submitNegotiationOffer` appends offers but never writes `relationshipScore`/`relationshipFactor`. Counterquote convergence comes only from round progress, so a conceding counterparty does not improve standing across rounds as documented. | `src/farmbench/engine/negotiation.ts#negotiationRelationshipFactor:162`; `#createNegotiationSession:301-333`; `#submitNegotiationOffer:411-469`; no post-open `relationshipScore` write (source-wide grep) | On each accepted/conceded round, update persisted `relationshipScore` by a bounded catalog-derived concession increment and recompute `relationshipFactor`; use the updated factor in `counterQuoteForRound` so concessions feed back into terms. | Two sessions with identical seed/fair price where one makes a concession; assert the conceding session's later counterquote is closer to the farmer's price via the updated factor. | No concession; assert the factor/score are unchanged and counterquotes follow the published round curve only. |

## Now-fixed / resolved since prior audit (source + committed-artifact)

- Reservation redaction centralized in `publicNegotiationSessions` (`advanced-systems-negotiation.ts:8`, source-verified).
- Night expiry sweep wired (`negotiation.ts#expireNegotiationSessions`, caller `financial-lifecycle.ts:211`, source-verified).
- Caller-forged fair price/standing/price/reserve are ignored and reported (`advanced-systems.ts:389-402,472-518`, source-verified).

## Checked non-findings (no grounded defect)

- `seededReservationPriceCents` is hidden and catalog/seed-derived (`negotiation.ts:181-217`).
- `counterQuoteForRound` returns a bounded value between opening and reservation (`negotiation.ts:256-276`).
- Agreed price/rent drive one settlement each (`advanced-systems.ts:562`, `leases.ts:407`).
- Expired/refused sessions cannot settle (`negotiation.ts:380-385`, `advanced-systems.ts:563`).
