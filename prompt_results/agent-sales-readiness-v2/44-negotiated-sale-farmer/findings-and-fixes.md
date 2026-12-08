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
- **Re-verified:** `settle_negotiated_sale` still calls `sellSpotLot` with `priceIsStateDerived` defaulted to false (advanced-systems.ts:651-662), the clamp is still `!priceIsStateDerived && priceCentsPerUnit > authoritativePriceCents * 2` (engine/markets.ts:942-949), and the result still reports `priceCents: agreedPriceCents` (:687) next to the real `revenueCents` (:691) (`source-verified`).
- **Improved fix:** prefer `authoritativePriceCentsPerUnit: markCents` (the exact mark the band at advanced-systems.ts:621-625 already validated) over simply setting `priceIsStateDerived=true`. Both make settlement agree with the band, but passing the mark keeps the sample-grade override at engine/markets.ts:945-949 and documents why the cap is lifted; `priceIsStateDerived=true` alone would also skip the cap on any future caller that forgets the band. Regression to watch: the clamp also protects non-negotiated callers, so do not change `sellSpotLot`'s defaults - only this call site.

---

## F44-2 (Low) — Settled sessions keep `status: 'accepted'`

- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/advanced-systems.ts:671-679` (only `note: 'settled'` changes).
- **Why it matters:** the public session view still shows an accepted session with an `agreedPriceCents` after the sale, and `expireNegotiationSessions` will not close it. Only the `ALREADY_SETTLED` note guard prevents a double sale, so any future reader that keys on `status` can re-offer a settled session.
- **Exact fix:** set `status: 'settled'` (or a dedicated terminal status) and have `publicNegotiationSessions` expose it; keep the `ALREADY_SETTLED` guard as defence in depth.
- **Positive regression:** after settlement the session status is terminal and `settle_negotiated_sale` again returns `ALREADY_SETTLED`.
- **Negative regression:** an accepted-but-unsettled session is still settleable.
- **Re-verified:** the settlement write still only sets `note: 'settled'` (advanced-systems.ts:671-679) and `expireNegotiationSession` still acts only on `status === 'open'` (engine/negotiation.ts:553-563) (`source-verified`).

---

## F44-3 (Low -> Medium) — Settlement band is not disclosed before the attempt

- **Evidence class:** source-verified
- **Exact location:** `negotiatedSalePriceWithinBand` lives only in the settle handler (`advanced-systems.ts:625-636`); the public session view (advanced-systems-negotiation.ts:8-43) reports `agreedPriceCents` but not the mark or band.
- **Why it matters:** an agent can reach `ACCEPTED` and then be rejected at settlement with `VALIDATION_ERROR` because the agreed price is outside 0.5×–2× the mark, with no prior warning. This is avoidable friction.
- **Exact fix:** include `marketMarkCents`, `bandMinCents` and `bandMaxCents` in the session view and/or an alert when the accepted price approaches a band edge.
- **Positive regression:** the session view's band contains `agreedPriceCents` exactly when `settle_negotiated_sale` succeeds.
- **Negative regression:** a caller still cannot supply or widen the band.
- **Correction (Low -> Medium):** this is not just avoidable friction. Because `submitNegotiationOffer` marks a session `accepted` without any band check (engine/negotiation.ts:421-433) and `reopenNegotiationSession` refuses an accepted session (engine/negotiation.ts:508-513), an accepted-but-out-of-band session is stranded with no recovery path (see NEW-01). The band at advanced-systems.ts:625-636 is only reached at settlement (`source-verified`).

---

## F44-4 (Low) — `ignoredArgs` hides an ignored caller price when it equals the engine value

- **Evidence class:** source-verified
- **Exact location:** `make_negotiation_offer` at `src/farmbench/tools/registry/advanced-systems.ts:537-541` (`callerFairPriceCents !== fairPriceCents` condition).
- **Why it matters:** the caller's `fairPriceCents` is always ignored, but it is only reported when it differs from the engine value. An agent that happens to send the same number gets no `ignoredArgs` signal and may believe its input was honoured.
- **Exact fix:** report `fairPriceCents` whenever the key was supplied, regardless of value.
- **Positive regression:** supplying `fairPriceCents` equal to the engine value still returns it in `ignoredArgs`.
- **Negative regression:** omitting the key returns no `ignoredArgs` entry.
- **Scope correction:** the same value-dependent echo exists at `open_negotiation` (advanced-systems.ts:417: `callerFairPriceCents !== 0 ? ['fairPriceCents'] : []`), so a caller that passes the engine's own number gets no signal there either. Fix both sites with one `keySupplied` helper (`source-verified`).

---

## New findings (enhancement pass)

### NEW-01 (Medium) — An accepted session can be permanently unsettleable

- **Evidence class:** source-verified
- **Exact location:** acceptance in `submitNegotiationOffer` at `src/farmbench/engine/negotiation.ts:421-433` (for an output sale the counterparty accepts any farmer offer at or below the hidden reservation); the settlement band at `src/farmbench/tools/registry/advanced-systems.ts:621-636`; reopening at `src/farmbench/engine/negotiation.ts:493-551` (only `expired`, `refused`, `withdrawn`).
- **Why it matters:** the reservation sits near the engine mark, so an offer below `0.5 x mark` is accepted (`offer <= reservation`) but then fails `negotiatedSalePriceWithinBand` at settlement with `VALIDATION_ERROR`. The session is already `accepted`, so `reopen_negotiation` refuses it and no registered tool can withdraw it: the session is stuck forever and the negotiated deal is lost. The agent is punished for a price the counterparty explicitly accepted.
- **Exact fix:** call `negotiatedSalePriceWithinBand` with the same mark computation settlement uses (`marketPrice(market, marketCrop(lot.productId)) || lot.valueCents / lot.quantity`, advanced-systems.ts:621-624) before returning `ACCEPTED` (treat out-of-band as `REFUSED` or counter it), and/or allow `reopen_negotiation` (or a withdraw action) for `accepted` sessions that were never settled. Disclose the band in the session view (F44-3).
- **Positive regression:** an offer below 0.5 x mark is not returned as `ACCEPTED`; every `ACCEPTED` session can be settled exactly once.
- **Negative regression:** an in-band accepted session still settles, and a second settle returns `ALREADY_SETTLED`.

### NEW-02 (Low) — Settlement is not bound to the negotiated subject lot or unit

- **Evidence class:** source-verified
- **Exact location:** `settle_negotiated_sale` at `src/farmbench/tools/registry/advanced-systems.ts:601-609` (`lotId` may be any lot; quantity comes from the accepted offer or the caller), `:621-625` (the band uses the override lot's mark), and `:681-693` (the offer's `unit` is echoed but never compared with `lot.unit`).
- **Why it matters:** a price negotiated for subject A can be settled against lot B of another product, and an offer quantity expressed in one unit can be applied to a lot booked in another (e.g. an offer in bushels settled against a pound lot). The band bounds the price against the lot actually sold, so this is not a mint, but the settled deal can differ from the one the counterparty accepted, and the agent gets no warning. It is also the only unintended escape from an out-of-band accepted session (NEW-01): passing a lot whose mark makes the band pass settles a different lot instead of fixing the session.
- **Exact fix:** when `session.subjectId` names an inventory lot, require the settled `lotId` to be that lot (or at least the same `productId`); reject an offer `unit` that differs from `lot.unit` (or convert explicitly), and report the lot/product actually settled against the session subject.
- **Positive regression:** passing a lot of a different product, or a mismatched unit, returns a specific `VALIDATION_ERROR` before any cash posts.
- **Negative regression:** settling the subject lot in the same unit still succeeds; omitting `lotId` still defaults to `session.subjectId`.

---

## Enhancement pass summary

| Disposition | Findings |
|---|---|
| Confirmed | F44-1 (Medium; fix improved), F44-2 (Low) |
| Corrected | F44-3 (Low -> Medium), F44-4 (Low; scope extended) |
| Invalidated | none |
| Superseded | none |
| Needs-runtime | none (all claims re-derived from source) |
| New | NEW-01 (Medium), NEW-02 (Low) |

Runtime was not re-probed: no dispatcher probe was authorized, so realised proceeds remain `not re-probed` under seed 42 / "standard diversified farm" / 365 days.
