# Stage 1 — Orientation

**Question:** does an observation tool expose current cash bids and weight-class
advice before any sale?

## What the source shows

- `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
  registers `manage_markets` (order 114.0, `M/A/E`) with `action: 'bid'` and
  `action: 'weight'`.
- `action: 'bid'` with a crop reads `cashBidCents(state, crop, seed)` and the
  quote unit; with a `lotId` it reads `spotQuoteForLot` first and then a bid
  around that lot quote, returning `spreadCentsPerUnit` and
  `enablingTool: 'sell_spot'`.
- `action: 'weight'` accepts `species` or `herdId`; with a herd it reads the
  persisted `herd.avgWeightKg` (`weightSource: 'herd-state'`) and returns the
  assessment, adding `enablingTool: 'send_to_processing'` when advice is `sell`.
- `src/farmbench/engine/observe.ts#buildObservation` carries the market slice
  and alerts every round.

## Verdict

**Works.** Both signals are reachable before a sale and name their enabling tools.
No gap at this stage.

## Evidence

Source-verified: `registry/market-rhythm.ts#marketRhythmToolEntries`.
