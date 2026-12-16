# Stage 6 — Capacity

**Question:** confirm the buyer band limits the quantity the agent can sell, not
just a displayed label.

## What the source shows

- In `sellLivestockProduct` the band-derived cap is 2,000/500/100 lb.
- `buyerChannelGate` returns `saleableLb = min(quantity, cap)`; the handler
  refuses when `saleableLb < quantity` with `BUYER_CHANNEL_CAP` and no state change.
- `DEFAULT_BUYER_CHANNEL_LB` (500) is the default when no cap is supplied.
- The apiary management path reports the same band/cap, and the buyer-standing
  readout exposes `inspectionFrequency`.

## Verdict

**Works.** The cap is enforced as a refusal: capacity is a settlement limit, not a label. A partial sale is left to the agent (sell `cap` pounds, then the rest later).

## Evidence

Source-verified: `engine/apiary-quality.ts#buyerChannelGate`,
`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
