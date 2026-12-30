# Stage 6 — Lot value cap

**Status: works against minting; the cost-basis cap is bypassed on the premium channel.**

- Probe: `bun .../probes/probe-flower-grade-premium.ts 1` (and seed 2).
- Observed: two `florist_b` lots booked at 5000 c/bunch and 10 c/bunch sold at
  656 and 657 c/bunch respectively (20 bunches each; cash Δ +11920 and +11940). A booked
  value far above the quote never lifts the price; a booked value far below the quote
  does not reduce it.
- Symbols inspected: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
  `#qualityAdjustedPriceCents`; `src/farmbench/tools/registry/market-channels.ts`
  (`settledLotPriceCents` call around 1305, `bookValueIsCostBasisOnly: true` around 1329).

## Trace

`settledLotPriceCents` clamps a positive booked `settledValueCentsPerUnit` to
`Math.min(settled, gradeAdjustedMarketPriceCents)` whenever `bookValueIsCostBasisOnly` is
false, and refuses to price a zero quote even with a booked value. `sell_direct` sets
`bookValueIsCostBasisOnly: true` for any channel with `price_premium_pct > 0`
(`florist_direct` is 18%), so the quote is used directly and the booked value neither
caps nor inflates. `settleFloristDemand` does not set the flag, so its bill is capped
by the booked value — but in our probe the lot's booked value equalled the quote, so the
grade haircut still reduced it to 507.

## Gap

The design doc (`enterprise-economics.md#Chains and sale paths`) states the payable is
the "lower of booked value and quote". On `florist_direct` that cap is intentionally
bypassed, so a low-booked lot is not reduced. This is not a caller-controllable mint
(the booked value is state-derived and the quote still caps it above), but the published
rule and the code disagree (finding M5).
