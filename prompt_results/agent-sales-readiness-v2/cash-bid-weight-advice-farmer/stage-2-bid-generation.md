# Stage 2 - Bid generation

Question: does `cashBidCents` emit a seeded noisy bid tied to a real market close?

## Verdict

Fully functional as a read-only signal. The bid is a deterministic seeded draw around a persisted close (or an authoritative lot quote), bounded to ±2%.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Function | `market-rhythm.ts#cashBidCents` (268-291) | source-verified | Pass |
| Anchored to the market close | `state.market?.pricesCents[marketCropId]` (274-276) | source-verified | Pass |
| Optional authoritative lot quote | `basePriceCentsPerUnit` from `spotQuoteForLot` (152-157 in the tool) | source-verified | Pass |
| Missing price | Returns `null` (277-282) | source-verified | Pass |
| Seeded noise | `uniform(seed, 'markets.report', state.clock.day, 'bid:<crop>', 0)` (283-289) | source-verified | Pass |
| Bounded | `current * (0.98 + cadence * 0.04)` -> ±2% | source-verified | Pass |
| Positive | `Math.max(1, Math.round(...))` (290) | source-verified | Pass |
| Year-varying | Coordinate uses only `clock.day`, not `yearIndex` | source-verified | **Gap - F03-4** |
| Executable | No sale or settlement handler consumes the bid | source-verified | **Gap - F03-1** |

## Trace

`cashBidCents` reads the persisted close for the crop (or a caller-passed authoritative per-unit quote) and multiplies it by a seeded factor in `[0.98, 1.02)` drawn from the isolated `markets.report` stream at the current day. The same seed and day reproduce the same bid, so it is a deterministic noisy read rather than a random walk. It is never written to state and never passed to a sale; the tool reports `bidBasis: 'market-close'` or `'lot-quote'` so the anchor is disclosed, but nothing tells the agent the bid is non-executable. Because the coordinate omits the year index, the noise repeats on the same day of every year.

## Findings

- **F03-1 (High)** - the bid is advisory with no execution path and is not labelled as such.
- **F03-4 (Low)** - the draw omits the year index.
