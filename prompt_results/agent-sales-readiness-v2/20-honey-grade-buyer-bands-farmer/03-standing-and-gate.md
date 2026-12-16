# Stage 3 — Standing and gate

**Question:** check `buyerStanding` and `buyerChannelGate`; does low standing
actually block or shrink a channel?

## What the source shows

- `src/farmbench/engine/apiary-quality.ts#buyerStanding` turns delivered/missed
  contracts, residue violations and years trading into a 0-100 score, a band
  (`preferred` ≥85, `reliable` ≥60, `watch` ≥30, else `suspended`), the
  `premiumPct` from `BUYER_BAND_PREMIUM_PCT` and an inspection frequency.
- `#buyerChannelGate` blocks `suspended` outright (`BUYER_SUSPENDED`, multiplier
  0.5) and otherwise caps saleable pounds at the channel capacity, returning
  `BUYER_CHANNEL_CAP` when the requested quantity exceeds it.
- In `sellLivestockProduct`, the authoritative band is the worse of the state band
  and any persisted band; capacity is 2,000 lb (preferred), 500 (reliable), 100
  (watch). Exceeding it refuses the whole sale (no partial clear).
- `buyerStandingPriceMultiplier` converts the band into the price multiplier.

## Verdict

**Works.** Standing is not cosmetic: it blocks, caps and reprices. The whole-lot
refusal (rather than partial sale) is a usability choice, not a broken gate.

## Evidence

Source-verified: `engine/apiary-quality.ts#buyerStanding`,
`#buyerChannelGate`, `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
