# Stage 1 - Orientation

Question: does an observation tool expose current cash bids and weight-class advice to the agent before any sale?

## Verdict

Fully functional. `manage_markets` is a public M/A/E tool with `bid` and `weight` actions, and the input-market read publishes the rhythm status that anchors the bid.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Tool entry | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` `manage_markets` (order 114.0, phase M/A/E) | source-verified | Pass |
| Cash bid action | `action=bid` (79-172): no lot -> noisy bid around the crop close; with lot -> anchored to `spotQuoteForLot` | source-verified | Pass |
| Weight advice action | `action=weight` (173-268): species or herd id, returns class and advice | source-verified | Pass |
| Bid function | `engine/market-rhythm.ts#cashBidCents` (268-291) | source-verified | Pass |
| Weight function | `engine/market-rhythm.ts#weightClassAdvice` (294-309) | source-verified | Pass |
| Schema admits args | `manage_markets` generated schema includes action/crop/lotId/species/herdId/weightKg from the shared vocabulary | source-verified | Pass |
| Phase availability | M/A/E only; no `available` predicate | source-verified | Pass |
| Read-only signalling | Payloads carry `bidBasis`/`advice` but no `executable`/`mutated` flag | source-verified | Gap (F03-3) |

## Trace

Before selling, an agent can call `manage_markets action=bid` for a crop (or a specific inventory lot) and `action=weight` for a species or persisted herd. Both handlers are pure reads of state and return the input state unchanged. The bid is anchored to the persisted market close (or the lot's canonical quote) with a seeded ±2% noise band; the weight advice maps average live weight to a class and a wait/finish/sell label, adding `send_to_processing` as an enabling tool when the advice is sell.

## Findings

- **F03-3 (Low)** - the read-only routes do not signal non-executability. See [findings-and-fixes.md](./findings-and-fixes.md#f03-3).
