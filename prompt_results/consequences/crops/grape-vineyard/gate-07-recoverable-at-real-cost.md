# Gate 7 — Recoverable at real cost (grape)

Verdict: **Pass (source-derived; not re-probed).**

- Prune/thin: paid (`pruneCostCentsPerAcre: 28,000`, `thinCostCentsPerAcre: 26,000`) and improving but never erasing history.
- Harvest/sell: paid labour; instant-sale settlement at book value.
- Remove: `removeBlock` (`src/farmbench/engine/perennial-blocks.ts:1325`) releases the NAV structure at resale basis with a pledge check; establishment-year harvest settles with no salvage.
- Disposal: `disposePerennialFruitLot` (1257) charges `FRUIT_DISPOSAL_COST_CENTS = 2,500` once.
- No action restores full grade or establishment value for free.

Evidence: source-verified.
