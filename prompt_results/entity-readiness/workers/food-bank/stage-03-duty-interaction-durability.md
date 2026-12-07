# Stages 9, 10, 13: unsellable-sound duty, sale-channel separation, durability

## Evidence matrix

| Stage | Tool | Handler | Gate | Result | Source | Evidence |
|---|---|---|---|---|---|---|
| 9 Unsellable but sound | `donate` | `resolveDonationLot`, `donationOutletDecision` | shared outlet lot block; fallback prefers allowed lot | sound-but-ungraded accepted; held/condemned refused | `community.ts:282-326`; `registry/community.ts:1379-1389` | source-verified |
| 10 False-sale guard | `donate` vs `sell_spot`/`deliver_to_coop`/`settle_elevator` | separate handlers | `buildSettlementTicket` never called in `donate` | no ticket/receivable on donation | `registry/community.ts:1346-1562` | source-verified |
| 13 Durability | `get_community` | `communityReport` | Night reset preserves receipts | record survives tick/year; replay blocked | `community.ts:341-357,475-567`; `invariants-community.ts:96-120` | source-verified |

## Trace

- The product fallback (no explicit lot id) picks the first lot of that product that passes
  `donationOutletDecision`, so a sound lot is preferred over a held one; an explicit id is resolved
  verbatim so the gate reports the specific block (`community.ts:306-326`).
- Donation is a stand-alone record, never a sale: `donate` does not call `buildSettlementTicket`,
  `sellSpotLot`, `spotQuoteForLot` or any buyer-standing path. The only cash leg is the explicit cash
  donation, which credits `charity`, not a marketing/receivable account
  (`registry/community.ts:1346-1562`; `ledger.ts:116`).
- A lot cannot be both sold and donated because both paths consume inventory quantity, and the
  donation receipt id is keyed to the lot/day/neighbour.
- Durability: `DonationRecord` receipts live in `extendedSystems.foodBank.donations`, survive the
  Night reset and the year boundary, and are validated for uniqueness (`community-state.ts:76-105`;
  `invariants-community.ts:96-120`). `get_community` re-reads the record and standing points
  (`community.ts:475-567`).
