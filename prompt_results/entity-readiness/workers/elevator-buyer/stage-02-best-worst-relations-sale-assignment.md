# Stage 2 — Best and worst relations, sale assignment

## Scope
Verify standing changes price/terms offered, poor relations produce worse terms/refusals, and the buyer-owned negotiation profile is `neg-buyer-standard`.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Standing drives price: 0.95..1.05 band centered at 50 | `reputation.ts#reputationPriceMultiplier` | source-verified |
| Standing drives terms: 1.0..1.1 band | `reputation.ts#reputationTermsMultiplier` | source-verified |
| Score bounded 0..100, banded, blacklisted below 15 | `reputation.ts#REPUTATION_MIN_SCORE`, `#REPUTATION_MAX_SCORE`, `#reputationBand` | source-verified |
| Sale adds standing (+1/+2) on the canonical buyer key | `reputation.ts#recordSaleReputation`, `buyer-standing.ts#recordBuyerSale` | source-verified |
| Buyer sale path applies standing once via `counterpartyScore` | `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Blacklisted buyer blocks sale | `buyer-standing.ts#buyerStandingBlock` → `BUYER_SUSPENDED` | source-verified |
| `open_negotiation` selects `neg-buyer-standard` for `counterpartyKind: 'buyer'` and forces `elevator-staff` | `advanced-systems.ts#openNegotiationTool`, `negotiation/profiles.json` | source-verified |
| `neg-buyer-standard` terms | `profiles.json`: 4 rounds, 1.5%/1%, 20% weight, 10% spread, 5-day expiry | source-verified |
| Terms lookups are all reachable | `negotiation.ts#negotiationRelationshipFactor`, `#seededReservationPriceCents` | source-verified |
| Only some terms published in observation | `advanced-systems-negotiation.ts#publicNegotiationSessions` | source-verified |

## Gate trace

- **Exposed:** `open_negotiation`, `make_negotiation_offer`, `settle_negotiated_sale`, `get_negotiation_status` are in `advancedSystemsToolEntries` (registry-visible).
- **Reachable:** buyer profile selection needs only a catalog negotiation profile; `relationshipScore` comes from `getBuyerStanding` (persisted).
- **Executed:** `createNegotiationSession` seeds hidden reservation from profile+score; `recordSaleReputation` moves the score after each sale.
- **Effective:** score bidirectionally affects price (0.95–1.05x) and terms (1.0–1.1x); low score (<15) blocks the sale (refusal). Best relations (score 100) pay 1.05x; worst (0) 0.95x or suspended.
- **Observable:** `get_reputation`, `buyerStaffView`, `get_negotiation_status` (score, band, factor, maxRounds, expiry, acceptedBand).
- **Settled/durable:** standing persists in `state.reputation` (bounded); `assertStateInvariants` runs; standing survives ticks.
- **Repeatable:** each settled sale adds standing again; no one-shot flag.

## Verdict

**Functional.** The buyer's profile is `neg-buyer-standard`, standing changes both price and terms, and a poor relationship can suspend the buyer. Missing published concession/spread terms are recorded as `ELEV-M3`. A High gap: a negotiated buyer sale bypasses quality/lien gates (`ELEV-H1`).
