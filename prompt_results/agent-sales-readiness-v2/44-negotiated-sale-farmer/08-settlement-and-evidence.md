# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** A settled negotiation consumes the lot, posts a balanced cash/crop-sales entry and updates the counterparty's standing (`advanced-systems.ts:750-800`), so cash, inventory and standing move in-season.
- **source-verified** The reservation is hidden from the agent but fully seeded, so the same seed/day/session reproduces the same negotiation.
- **source-verified** An out-of-band agreed price is refused and the session is recoverable via reopen.
- **committed-artifact** `lat.md/enterprise-economics.md#Options and negotiation` documents the seeded, bounded session with a hidden reservation.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the settlement flow is traced from the handler.
- **source-verified** No paired lens isolates negotiated vs posted-price sale in the lifecycle drivers.

Verdict: not cosmetic; the agreed price is the paid price and the band guards it.
