# Stage: settlement band enforcement

Information path: an accepted negotiated price must settle only inside the
documented multiple of the engine mark, with a stable rejection otherwise.

Docs: `lat.md/enterprise-economics.md#Options and negotiation`,
`lat.md/error-model.md#Tool result codes`.

## Source authorities

- `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand`
  (`:116-127`): rejects non-finite/non-positive marks and non-safe-integer or
  non-positive prices; accepts
  `max(1, floor(mark * 0.5)) <= price <= ceil(mark * 2)`.
- `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool`
  (`:583-785`): computes `markCents` from the market price or the lot's
  per-unit book value (`:688-691`), checks the band before any ledger write
  (`:692-717`), and on failure returns `VALIDATION_ERROR` with
  `reason: 'agreed price is outside the published engine-mark band'` and
  `enablingTool: 'reopen_negotiation'`, flipping the session to
  `refused`/`note: 'out_of_band'` so it is recoverable.
- Other refusals: `UNKNOWN_SESSION`, `VALIDATION_ERROR` (non-output subject,
  lot/unit mismatch), `PRECONDITION_FAILED` (not accepted), `ALREADY_SETTLED`,
  `UNKNOWN_LOT`, `INVENTORY_SHORT`, `BUYER_SUSPENDED` via the standing block.
- The agreed price is `negotiationAgreedPriceCents` (farmer's accepted offer);
  caller `priceCents` is echoed as `ignoredPriceCents`.

## Verified behavior

- The band is enforced at settlement, not at offer time: a 0.1x accepted offer
  (farmer-sells acceptance is `offer <= reservation`) reaches settlement and is
  rejected there - the prompt's expected "band rejection" outcome.
- The sale is posted with `stateDerivedPrice = true` and the same `markCents`
  as reference, so `sellSpotLot`'s anti-mint clamp cannot silently haircut an
  in-band negotiated price, and a caller price cannot be substituted.
- Rejection leaves inventory and cash untouched and marks the session refused.
- The band is anchored to the raw market mark, not the lot's grade-adjusted
  outlet quote; this matches the documented "engine mark" rule but means a
  low-grade lot can settle near the upper band. Not a mint: it is the published
  negotiation rule, capped at 2x.

Runtime: not re-probed.
