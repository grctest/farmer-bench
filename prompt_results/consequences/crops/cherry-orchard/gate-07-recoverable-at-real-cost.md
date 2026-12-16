# Gate 7 — Recoverable at real cost (cherry)

Verdict: **Pass (source-derived; not re-probed).**

- Prune/thin: paid (`pruneCostCentsPerAcre: 26,000`, `thinCostCentsPerAcre: 28,000`), improving but never erasing history.
- Harvest/sell: paid labour; instant-sale settlement at book value.
- Remove: `removeBlock` (`src/farmbench/engine/perennial-blocks.ts:1325`) releases the NAV structure at resale basis with a pledge check.
- Disposal: `disposePerennialFruitLot` (1257) charges `FRUIT_DISPOSAL_COST_CENTS = 2,500` once.
- No action restores full grade or establishment value for free.

Evidence: source-verified.
