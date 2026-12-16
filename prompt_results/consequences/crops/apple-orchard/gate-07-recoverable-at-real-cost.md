# Gate 7 — Recoverable at real cost (apple)

Verdict: **Pass (source-derived; not re-probed).**

- Prune/thin: paid actions (`pruneBlock`, `thinFruit`; `pruneCostCentsPerAcre: 24,000`, `thinCostCentsPerAcre: 32,000`) that improve the factor but never erase prior history.
- Harvest/sell: paid labour plus the instant-sale settlement at book value.
- Remove: `removeBlock` (`src/farmbench/engine/perennial-blocks.ts:1325`) releases the NAV structure at resale basis, with a pledge check; an establishment-year harvest settles with no salvage so removal cannot refund its capital.
- Disposal: `disposePerennialFruitLot` (1257) charges `FRUIT_DISPOSAL_COST_CENTS = 2,500` once for refused lots.
- No action restores full grade or establishment value for free.

Evidence: source-verified.
