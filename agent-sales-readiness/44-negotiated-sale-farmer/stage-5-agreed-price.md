# Stage 5 — Agreed price

The documented promise is that `negotiationAgreedPriceCents` is the engine-derived price used for payment. The second half is true — settlement pays exactly that value — but the first half is not: the function returns the farmer's last accepted offer, so the "agreed price" is the agent's own ask cleared against a hidden reservation and a [0.5×, 2×] band, not an engine quote. The engine's counter-quote is never paid, so the geometric concession schedule (stage 3) is informational only.

## What works

- `negotiationAcceptedOffer` walks the offers backwards and returns the last `by: 'farmer'` offer only when the session status is `accepted` (`src/farmbench/engine/negotiation.ts:362-374`); `negotiationAgreedPriceCents` returns its `priceCents` (`:376-381`). An unaccepted session yields `null`, which settlement treats as a precondition failure (`advanced-systems.ts:476-484`). [[lat.md/enterprise-economics#Options and negotiation]]
- The agreed price is genuinely the payment basis: `settle_negotiated_sale` passes it to `sellSpotLot` as the unit price (`advanced-systems.ts:477,529-540`) and returns it as `data.priceCents` (`:565`). The Wave C regression asserts that a caller `priceCents: 1` is ignored and `priceCents` equals the agreed value (`tests/unit/tools/wave-c-coop.test.ts:86-103`).
- The accepted price is gated by the hidden reservation at offer time (`negotiation.ts:311-314`) and by the published band at settlement time (`advanced-systems.ts:516-527`), so it cannot be arbitrary. The multi-round unit test pins `negotiationAgreedPriceCents(accepted.session) === reservation` when the farmer offers exactly the reservation (`tests/unit/engine/negotiation-options-marketing.test.ts:123`).

## What is broken or missing for an AI agent

- **"Engine-derived" is a misnomer.** The engine derives the reservation (walk-away) and counter-quotes, but `negotiationAgreedPriceCents` echoes the farmer's offer (`negotiation.ts:363-381`); `counterQuoteForRound` has no settlement caller (its only caller is `submitNegotiationOffer` at `:335-344`). An agent that simply offers just under the hidden reservation captures the full surplus up to the 2× band ceiling, instead of settling at an engine-set quote.
- **No provenance in tool data.** `publicNegotiationSessions` exposes `agreedPriceCents` (`advanced-systems.ts:94`) without indicating whether it came from the farmer offer or an engine quote, so the agent cannot distinguish "I named this price" from "the engine priced this lot" — the exact distinction the persona's lens tests.
- **Price and band mark can drift.** The mark used at settlement is the *current* market price (or lot book value) at `advanced-systems.ts:512-515`, while the fair price was captured at open (`:287-297`). A market move inside the 3–5 day expiry window (`src/farmbench/catalog/data/negotiation/profiles.json:23,28`) can push an agreed price out of band at settlement even though it was acceptable when agreed.

## How to fix

- Decide and document the meaning of "engine-derived agreed price". If it should be an engine quote, set the accepted session's agreed value from the engine counter-quote at acceptance in `submitNegotiationOffer` (`negotiation.ts:311-324`) and make `negotiationAgreedPriceCents` return that value; if the farmer's cleared offer is intended, rename the field in tool data and docs to `agreedFarmerOfferCents` and state that "engine-derived" means "cleared against the hidden reservation and band".
- Add `agreedPriceSource: 'farmer_offer' | 'engine_quote'` (and the round number) to `publicNegotiationSessions` (`advanced-systems.ts:76-96`) and to the settlement result (`:558-572`).
- Recompute the fair-price/mark at settlement only for the band check while keeping the agreed price fixed, or pin the band to the session's persisted `fairPriceCents` so a price agreed in good faith cannot be invalidated by a market move.

## Evidence

Source-verified: `negotiation.ts:311-314,335-344,362-381`; `advanced-systems.ts:76-96,287-297,476-484,512-515,529-540,558-572`; `src/farmbench/catalog/data/negotiation/profiles.json:20-33`; `tests/unit/tools/wave-c-coop.test.ts:86-103`; `tests/unit/engine/negotiation-options-marketing.test.ts:123`. [[lat.md/enterprise-economics#Options and negotiation]] [[lat.md/validity-evidence#Capabilities and disclosure]]. No runtime agreed-price probe was performed; the single `--seed 1` probe was the noop driver (folder README).
