# Stage 5 — Agreed price

Question: is `negotiationAgreedPriceCents` the engine-derived price used for payment?

## What works

- **source-verified** `negotiationAgreedPriceCents(session)` returns the accepted offer's price or null (`src/farmbench/engine/negotiation.ts:526-530`).
- **source-verified** `settle_negotiated_sale` reads it from the persisted session (`advanced-systems.ts:620-640`) and uses it as the sale price for `sellSpotLot` (`:825-840`), never a caller value.
- **source-verified** The same helper is used by the lease settlement (`src/farmbench/tools/registry/leases.ts:577`), so the agreed price is one authority.
- **source-verified** The settlement is refused if there is no accepted offer (`PRECONDITION_FAILED`, `:635-645`) or if the session was already settled (`ALREADY_SETTLED`, `:645-655`).

## What is broken

- **source-verified** The accepted price can be the agent's own offer (if the counterparty accepted), so the "agreed" price can exceed the fair mark; the band check at settlement is the only guard (stage 6).
- **source-verified** The caller `priceCents` argument is read (`:724`) but only echoed; it has no effect.

No caller-price settlement found.
