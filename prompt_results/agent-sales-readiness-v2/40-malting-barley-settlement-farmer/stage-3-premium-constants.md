# Stage 3 — Premium constants

**Works (source-verified).** `MALTING_PREMIUM_CENTS_PER_BU = 150` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40` are published at `src/farmbench/engine/market-sale-paths.ts:293-294`. They are consumed by real payments at two sites:

- `src/farmbench/tools/registry/markets-specialty.ts:1526-1528`: in spec → `price + 150`; out of spec → `price - 40`, before `maltingBarleySettlementCents` (`:1541`).
- `src/farmbench/tools/registry/logistics.ts:1692-1695`: the same pair is applied on the logistics/delivery path.
- `src/farmbench/tools/registry/quotes.ts:380` exposes the premium to the quote read.

So the constants are not dead declarations; they change realized cash on both sale paths.

**Broken / missing (finding F-03, LOW).** The rule is duplicated across `markets-specialty.ts` and `logistics.ts`. A future change to one site can desynchronize contract vs feed pricing without a compiler error.

**Fix.** Introduce one `maltingPricePairCents(markCents, passedSpec)` helper in `market-sale-paths.ts` built from the two constants, and call it from both tools.

Grounding: `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/catalog-domains.md`, `lat.md/engine-support.md`.
