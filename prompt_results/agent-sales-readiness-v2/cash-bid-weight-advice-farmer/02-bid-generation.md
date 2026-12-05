# 02 · Bid generation — `cashBidCents` seeded noisy bid tied to a real close

**Verdict: PASS as a read; FAIL as a tradable signal (F-02/F-04)** `[source-verified]`

```ts
export function cashBidCents(state, crop, seed) {
  const current = state.market?.pricesCents[marketCrop(crop)];
  if (current === undefined) return null;
  const cadence = uniform(seed, 'markets.report', state.clock.day, `bid:${crop}`, 0);
  return Math.max(1, Math.round(current * (0.98 + cadence * 0.04)));
}
```
`src/farmbench/engine/market-rhythm.ts:137-152`.

- **Tied to a real close:** base is persisted `pricesCents[marketCrop(crop)]` —
  the same close `sell_spot`, futures marks and `spotQuoteForLot` read. Rhythm
  steps (audit 02) and spike overlays (audit 04) therefore show up in bids.
- **Seeded noise:** ±2% band `[0.98, 1.02)` on the isolated `markets.report`
  stream, keyed by `(seed, day, bid:${crop})`. Same seed/day/crop ⇒ same bid in
  every phase that day; next day redraws. Dispatcher passes the run seed
  (`runner/dispatcher.ts:673` `seed: session.run.seed`), tool falls back to the
  literal `'farmbench'` only when no context seed is supplied
  (`tools/registry/market-rhythm.ts:37-38`) — F-05 LOW.
- **Read-only:** returns a number; mutates nothing; lat states this contract
  explicitly ("`cashBidCents` is read-only … advisory reads, not settlement
  authorities", `lat.md/events-markets.md:55`) `[historical]`.
- **Live callers (grep-verified):** exactly one — the `manage_markets` bid
  action (`tools/registry/market-rhythm.ts:60`). No sale outlet, observation
  slice or Night pass calls it. A published function whose only caller is a
  read tool is the advisory-only defect class the prompt names.

## Economic consequence

Bid noise (±2%) is the same order as report steps (audit 02) but is **not
settleable**: selling against a bid reading settles at the grade/book-capped
engine quote, so bid-vs-close spread is pure measurement noise with no cash
consequence. Fix direction in F-02.
