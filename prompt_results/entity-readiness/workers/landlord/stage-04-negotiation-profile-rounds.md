# Stage 4 - Negotiation profile and scheduling of rounds

Stage verdict: **Fully functional** technically.

The landlord profile carries exactly the published parameters, rounds are handler-driven, relationship weight enters terms, and expiry is enforced and recoverable.

## Trace

| Parameter | Value (source-verified) |
|---|---|
| Profile id | `neg-landlord-standard`, "Landlord renewal", `counterparty_kind: landlord` (catalog/data/negotiation/profiles.json:35-46). |
| Rounds | `max_rounds: 5` |
| Concession | `initial_concession_pct: 1`, `per_round_concession_pct: 1` |
| Relationship weight | `relationship_weight_pct: 35` |
| Reservation spread | `reservation_spread_pct: 8` |
| Expiry | `expiry_days: 14` |

| Concern | Evidence (source-verified) |
|---|---|
| Offer rounds | `make_negotiation_offer` validates turn, budget and expiry against the session (advanced-systems.ts:500-590; negotiation.ts). |
| Expiry | Session expiry from the profile; `reopen_negotiation` re-anchors an expired/refused session under the same id (registry/leases.ts:700-760). |
| Rent request expiry | `RENT_RENEGOTIATION_EXPIRY_DAYS = 14` and [[src/farmbench/engine/lease-engine.ts#rentRenegotiationDeadline]] (1075-1090); Night sweep `expireRentRenegotiations` (1812-1846). |

## Findings

None.
