# 06 · Sale decision — observe the spike, sell at the bumped engine close

**Verdict: TECH PASS / ECON FAIL at spot (F-01), PARTIAL via limit/futures** `[source-verified]`

## Decision surface

- Observe: `get_market_prices` (bumped `pricesCents` + `spikeMultiplier`),
  `get_events action=summary`, observation event alerts (audit 04 stage 01).
- Sell spot (phase `E`): handler prices off `counterpartySalePriceCents`
  (bumped close × standing) then `settledLotPriceCents` caps payable at lot
  book (`tools/registry/markets-tool-sell-spot.ts:242-251,583-635`).
- Park limit (phase `M/A/E`): threshold vs raw bumped close at Night
  (`engine/market-system.ts:1579-1642`).
- Futures: marks/closes re-price off bumped close via
  `futuresMarkPriceCents` (`engine/markets.ts:633-662`).

## The arithmetic that decides the verdict

Corn example at catalog base: book ≈460c/bu (audit 01 stage 04), unshocked
close ≈460c, spike close ≈607c (×1.32).

- `sell_spot` payable = min(bookSum 460, gradeAdj(607)) ≈ **460c** — spike gain 0.
- `settle_elevator`/`sell_direct`/coop/specialty: same `settledLotPriceCents`
  choke point → same result.
- Night limit fill: raw 607c passed to `sellSpotLot`; authoritative ≈460c,
  607 ≤ 2×460=920 ⇒ settles **607c** — spike captured, via the parity defect (F-01/audit 01 F-02).
- Long futures held over the spike: mark jumps with close; closing realise it
  minus convergence blending (`futuresMarkPriceCents` weight by days-to-expiry).

So the persona's intended action — "see spike, sell spot into it" — is exactly
the outlet where the bump is worthless. The working actions are the two the
prompt did not propose. That inversion is the finding.

## Timing note

Whatever the trigger phase, the bump remains in `pricesCents` until the next
evening step (stage 04), and `sell_spot` is evening-only — there is always at
least one evening sale opportunity at the bumped close. Timing is not the
constraint; the book cap is.
