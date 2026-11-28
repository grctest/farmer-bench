# Stage 6 — Decay-to-price (flower cooler)

**Intent.** Every florist outlet consumes the decayed grade; no caller can override grade/price; a cull cannot be sold as grade A.

| Gate | Current source | Result |
|---|---|---|
| Price authority | `settledLotPriceCents` (`market-sale-paths.ts` 205) and `GRADE_DISCOUNTS` (128-129, `grade-discounts.ts`) consume persisted lot grade | Pass for lots |
| Consistency | sale tools (market-channels/markets/markets-tool-sell-spot) use the same settlement helper | Pass |
| Override | caller price/grade labels ignored by settlement (state-derived) | Pass |
| Cooler gate | no requirement that bunches passed through a working cooler | Fail (F-C3) |

**Evidence matrix:** settledLotPriceCents [source-verified Pass]; GRADE_DISCOUNTS [source-verified Pass]; no cooler precondition [source-verified F-C3].

**Findings:** F-C3 (High). The grade-to-price chain works for lots; what is missing is the cooler dependency. **Regression:** + cooled lot earns more than warm-held lot; - (post-fix) sale with absent/failed cooler refused; cull cannot be sold as A.
