# Findings and fixes — negotiated sale farmer

Ranked Critical / High / Medium / Low. No Critical or High findings. Runtime was not probed.

---

## F44-1 (Medium) — Settled revenue can silently differ from the reported agreed price

- **Evidence class:** source-verified
- **Exact location:** `settle_negotiated_sale` calls `sellSpotLot` at `src/farmbench/tools/registry/advanced-systems.ts:651-662` without `priceIsStateDerived=true`; the anti-mint clamp is at `src/farmbench/engine/markets.ts:942-949` (`settlementPriceCents = ... !priceIsStateDerived && priceCentsPerUnit > authoritativePriceCents*2 ? authoritativePriceCents : priceCentsPerUnit`). The tool reports `priceCents: agreedPriceCents` at advanced-systems.ts:687.
- **Why it matters:** the agreed price is engine-derived from the accepted session and is already bounded by `negotiatedSalePriceWithinBand` against the market/lot mark. But `sellSpotLot` compares it against the elevator spot quote (or another authoritative quote) and can settle at that quote instead. Whenever `agreedPrice > 2 × spotQuote`, the agent is told it got the agreed price while the ledger receives less. This is a silent economic haircut on a legitimate in-band sale.
- **Exact fix:** pass `priceIsStateDerived=true` (the agreed price is state-derived) and, for a lot with no exchange quote, pass `authoritativePriceCentsPerUnit` from the same mark used by the band. Alternatively, make the band compare against the same authoritative quote `sellSpotLot` will use, so the two gates cannot disagree.
- **Positive regression:** a session whose agreed price is 1.5× the lot mark but >2× the elevator spot quote settles at the agreed price, and `data.revenueCents` equals `priceCents × quantity`.
- **Negative regression:** a forged session/offer that produces agreedPrice > 2× mark is still rejected by `negotiatedSalePriceWithinBand` before settlement.

---

## F44-2 (Low) — Settled sessions keep `status: 'accepted'`

- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/advanced-systems.ts:671-679` (only `note: 'settled'` changes).
- **Why it matters:** the public session view still shows an accepted session with an `agreedPriceCents` after the sale, and `expireNegotiationSessions` will not close it. Only the `ALREADY_SETTLED` note guard prevents a double sale, so any future reader that keys on `status` can re-offer a settled session.
- **Exact fix:** set `status: 'settled'` (or a dedicated terminal status) and have `publicNegotiationSessions` expose it; keep the `ALREADY_SETTLED` guard as defence in depth.
- **Positive regression:** after settlement the session status is terminal and `settle_negotiated_sale` again returns `ALREADY_SETTLED`.
- **Negative regression:** an accepted-but-unsettled session is still settleable.

---

## F44-3 (Low) — Settlement band is not disclosed before the attempt

- **Evidence class:** source-verified
- **Exact location:** `negotiatedSalePriceWithinBand` lives only in the settle handler (`advanced-systems.ts:625-636`); the public session view (advanced-systems-negotiation.ts:8-43) reports `agreedPriceCents` but not the mark or band.
- **Why it matters:** an agent can reach `ACCEPTED` and then be rejected at settlement with `VALIDATION_ERROR` because the agreed price is outside 0.5×–2× the mark, with no prior warning. This is avoidable friction.
- **Exact fix:** include `marketMarkCents`, `bandMinCents` and `bandMaxCents` in the session view and/or an alert when the accepted price approaches a band edge.
- **Positive regression:** the session view's band contains `agreedPriceCents` exactly when `settle_negotiated_sale` succeeds.
- **Negative regression:** a caller still cannot supply or widen the band.

---

## F44-4 (Low) — `ignoredArgs` hides an ignored caller price when it equals the engine value

- **Evidence class:** source-verified
- **Exact location:** `make_negotiation_offer` at `src/farmbench/tools/registry/advanced-systems.ts:537-541` (`callerFairPriceCents !== fairPriceCents` condition).
- **Why it matters:** the caller's `fairPriceCents` is always ignored, but it is only reported when it differs from the engine value. An agent that happens to send the same number gets no `ignoredArgs` signal and may believe its input was honoured.
- **Exact fix:** report `fairPriceCents` whenever the key was supplied, regardless of value.
- **Positive regression:** supplying `fairPriceCents` equal to the engine value still returns it in `ignoredArgs`.
- **Negative regression:** omitting the key returns no `ignoredArgs` entry.
