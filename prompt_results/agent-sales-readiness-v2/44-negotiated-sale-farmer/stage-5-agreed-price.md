# Stage 5: Agreed price

Is `negotiationAgreedPriceCents` the engine-derived price used for payment?

## Design intent

lat.md/marketing-channels: settlement pays the agreed price from the accepted session.

## Source-verified evidence

- `negotiationAgreedPriceCents` (`negotiation.ts:487-491`) returns the last accepted farmer offer price.
- `settle_negotiated_sale` (`advanced-systems.ts:560,630`) uses it as the `sellSpotLot` price and echoes it as `priceCents` (`:661`).
- A caller `priceCents` is declared in the schema (`:539`) but only echoed as `ignoredPriceCents` (`:611,662-664`) — it never reaches the ledger.

## Verdict

WORKS — payment uses the session-agreed price; caller agreed prices are ignored.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
