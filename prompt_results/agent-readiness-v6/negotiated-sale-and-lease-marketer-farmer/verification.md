# Verification - negotiated-sale-and-lease marketer farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days.

## Probed?

No. No dispatcher probe was authorized; runtime behavior is **not re-probed**. No full test suite, check chain or live model provider was run. Claims are **source-verified**.

## Verified (source-verified)

- Session creation, hidden seeded reservation and relationship factor (`src/farmbench/engine/negotiation.ts#createNegotiationSession`, `#seededReservationPriceCents`, `#negotiationRelationshipFactor`).
- Redaction of reservation and old counterparty rounds (`src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`).
- Bounded counterquotes (`negotiation.ts#openingCounterQuoteCents`, `#counterQuoteForRound`, `#submitNegotiationOffer`).
- In-session concession memory (`negotiation.ts:463-476`).
- Expiry sweep and notice (`financial-lifecycle.ts:211`; `negotiation.ts#expireNegotiationSessions`).
- Reopen re-seeds reservation (`negotiation.ts#reopenNegotiationSession`).
- Negotiated sale settlement, lot identity and band check (`advanced-systems.ts`; `negotiation.ts#negotiatedSalePriceWithinBand`).
- Negotiated lease binding, band clamp and identity gate (`leases.ts`; `lease-engine.ts#createLeaseAgreement`, `#clampLeaseRentPerAcreCents`, `#leaseIdentityConflict`, `#nextLeaseSequenceId`).
- Reachability gap: no lease branch in the subject-mark resolver; parcel ids overlap no crop/product id (checked against `catalog/data/parcels.json`, crops and products).

## Not verified

- Any runtime negotiation outcome, agreed price, lease id or settlement amount.
- Whether a fixed-seed 365-day run reaches terminal state without harness faults.
- Economic viability of negotiated versus posted pricing.

## Queries used

- `grep "subjectKind"` across `src/farmbench`.
- `grep "settle_negotiated\|reopen_negotiation"` in `leases.ts`/`advanced-systems.ts`.
- `grep "expireNegotiationSessions"`.
- `grep "publicNegotiationSessions"`.
- Direct reads of `negotiation.ts`, the negotiation tool entries and `leases.ts`.
- Catalog id overlap check for parcels versus crops/products.

## Environment limitations

None. No Input/output error was encountered.
