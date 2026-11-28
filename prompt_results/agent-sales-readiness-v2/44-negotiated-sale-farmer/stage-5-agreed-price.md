# Stage 5 — Agreed price

**Works (source-verified).** `negotiationAgreedPriceCents(session)` (`src/farmbench/engine/negotiation.ts:487`) is the single agreed-price authority. Live callers:

- `src/farmbench/tools/registry/advanced-systems.ts:560` in `settle_negotiated_sale` — the value passed as `sellSpotLot`'s price (`:625-635`).
- `src/farmbench/tools/registry/advanced-systems-negotiation.ts:40` in the redacted status read.
- `src/farmbench/tools/registry/leases.ts:406` for lease negotiations.

The settlement tool also checks for an accepted offer (`:559-567`) and an already-settled marker (`:568-574`), so an agreed price only exists from a real accepted round. The data returned names both `priceCents: agreedPriceCents` and `ignoredPriceCents` for any caller value (`:659-664`).

**Broken / missing.** No agreed-price defect.

**Fix.** None.

Grounding: `lat.md/marketing-channels.md`, `lat.md/finance.md`, `lat.md/tool-domains.md`.
