# 108 Stage 4 — Acceptance

**Stage verdict: FUNCTIONAL.** An agreed price settles the crop sale once
and binds the lease once, both inside published bands, with caller prices
ignored. Residual: accepted sessions never expire for settlement (Stage 5,
F108-02) and id uniqueness is handler-unguarded (F108-03, Low).

## Evidence matrix

| Gate | Evidence | Exact symbol |
|---|---|---|
| Exposed | `settle_negotiated_sale` (negotiation, phase `*`, schema adds `priceCents` only to echo-ignore it) and `settle_negotiated_lease` (leases, `M/A/E`, owner-only binding via `hasLeaseBindingAuthority`). | `advanced-systems.ts#settleNegotiatedSaleTool`; `leases.ts` (`settle_negotiated_lease`) |
| Reachable | Sale: session must be `output`, accepted offer present, `note !== 'settled'`, lot exists with quantity ≥ accepted quantity (or caller quantity ≤ lot). Price band: `negotiatedSalePriceWithinBand(mark, agreed)` = [0.5×, 2×] engine mark (mark = market price or lot book/unit). Buyer standing block (`BUYER_SUSPENDED`) checked before posting. Lease: session `lease`, accepted offer, parcel from session `subjectId` (caller `parcelId` cannot override), parcel not already held, rent clamped `clampLeaseRentPerAcreCents` to Story County band. | `negotiation.ts#negotiatedSalePriceWithinBand`; `lease-engine.ts#clampLeaseRentPerAcreCents`; `buyer-standing.ts#buyerStandingBlock` |
| Executed | Sale delegates to `sellSpotLot(..., agreedPriceCents, ...)` (single settlement authority: grade/mark/counterparty gates inside) then `recordBuyerSale` (reputation). Lease builds `createLeaseAgreement{id, acres, clamped rent/ acre, structure:'fixed', parcelId, landlordId, sessionId, source:'negotiated'}` + leased parcel + new field. | `advanced-systems.ts` settle sale; `leases.ts`; `lease-engine.ts#createLeaseAgreement` |
| Effective | Agreed price is the farmer's last accepted offer (`negotiationAgreedPriceCents` — derived from offers, never a stored hidden bound). Caller settle-time `priceCents` echoed as `ignoredPriceCents`, never used. Rent actually bound is the clamped agreed/ acre × parcel acres (annual rent), installments split at creation. | `negotiation.ts#negotiationAgreedPriceCents`, `#negotiationAcceptedOffer` |
| Observable | Sale returns lot/qty/price/revenue/counterparty; lease returns agreement + fieldId + sessionId + agreed price. Rejections are specific (`UNKNOWN_LOT`, `INVENTORY_SHORT`, band `VALIDATION_ERROR` with mark, `UNKNOWN_PARCEL`, `ALREADY_HELD`, `UNAUTHORIZED_BINDING` enabling `assign_report`). | settle handlers |
| Settled/durable | Session `note:'settled'` flips in the same state write; second settle → `ALREADY_SETTLED` before any posting. Sale posts balanced ledger via `sellSpotLot` and consumes inventory once; lease rent enters NAV obligations via `contractedLeaseRentCents` and Night `leaseRentNight` (days 1/215, idempotent application key, standing dock on late). Lease ids: caller or `LEASE-{n}` by count — duplicate guard lives only in invariants, F108-03. | `markets.ts#sellSpotLot`; `scoring.ts#outstandingObligationsCents`; `finance/obligations-night.ts#leaseRentNight` |
| Repeatable/economical | One settlement per session by construction; a second cycle needs a fresh session (by design). Band/clamp caps mean negotiation upside is bounded — economically safe, never minting. | — |

## Trace

Accepted session → settle tool (band/clamp + standing + inventory/parcel
gates) → `sellSpotLot`/`createLeaseAgreement` → ledger `cash/crop_sales`
or lease agreement + parcel/field → session `note:'settled'` → NAV
(cash/inventory/obligations) → invariants (incl. duplicate lease ids).
