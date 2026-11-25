# Stage 5 — Agreed price

The persona expects the settled price to be engine-derived. In the current tree the "agreed price" is the farmer's last accepted offer, not an engine counter-quote — the converging quotes the agent watches never become payment.

## What works

- `negotiationAgreedPriceCents` (`src/farmbench/engine/negotiation.ts:377-381`) is a live helper used by `settle_negotiated_sale` (`src/farmbench/tools/registry/advanced-systems.ts:468`), and it returns a definite integer for an accepted session.
- The band guard (stage 6) and caller-price rejection still apply, so the farmer's offer cannot be arbitrary; it must clear the hidden reservation and sit inside `[0.5×mark, 2×mark]`. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## What is broken or missing for an AI agent

- `negotiationAcceptedOffer` (`:363-374`) returns the last `by:'farmer'` offer, and `negotiationAgreedPriceCents` returns its `priceCents` (`:380`). `counterQuoteForRound`'s result is persisted only as a counterparty offer (`:345-359`) and is never used by settlement (`advanced-systems.ts:467-468,520-531`).
- Effect: an agent can name any price at or below the hidden reservation (and above `0.5×mark`) and have it treated as the engine-agreed price, capturing the surplus. The "engine-derived" claim in the tool description (`advanced-systems.ts:447-448`) is inaccurate. [[lat.md/enterprise-economics#Options and negotiation]]
- `publicNegotiationSessions` and the settlement result expose no `agreedPriceSource`, so an agent cannot tell that the paid value came from its own offer.

## How to fix

- Decide and document semantics: either settle from the engine counter-quote in `submitNegotiationOffer` and have `negotiationAgreedPriceCents` return it, or rename the field to `agreedFarmerOfferCents` and state that "engine-derived" means cleared against a seed-derived reservation and band.
- Add `agreedPriceSource` to `publicNegotiationSessions` and the settlement result.

## Evidence

- `src/farmbench/engine/negotiation.ts:311-324,335-359,363-381`; `src/farmbench/tools/registry/advanced-systems.ts:447-448,467-468,520-531`; `tests/unit/tools/wave-c-coop.test.ts:56-116`. [[lat.md/enterprise-economics#Options and negotiation]]
- Probe availability: `--seed 1` blocked by EIO; agreed-price provenance is source-verified.
