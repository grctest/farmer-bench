# Verification - outlet-grading-arbitrage farmer

## Verified

- Source: `engine/market-sale-paths.ts`, `engine/grade-discounts.ts`,
  `engine/elevator.ts`, `engine/food-safety.ts`, `engine/value-added-processing.ts`,
  `engine/markets.ts`, `engine/market-system.ts`, `engine/direct-channels.ts`,
  `engine/dairy-operations.ts`, `tools/registry/markets-tool-sell-spot.ts`,
  `tools/registry/logistics.ts`, `tools/registry/market-channels.ts`,
  `tools/registry/market-sale-redirect.ts`, `tools/registry/value-added-processing.ts`.
- Runtime, seed 1, play CLI: `get_market_channels` listed `direct_csa` accepting corn
  at a 22% premium with 600 bu/day capacity.
- Runtime, function-level (`bun -e`, no simulation): 5,000 bu corn at 20% moisture,
  US No. 2, 460 c/bu -> shared settled price 451 c/bu; elevator drying 150,000 c and
  shrink 155,250 c (337.5 bu) = 305,250 c extra.

## Not verified

- No wet grain lot was harvested and sold through both outlets end-to-end; the moisture
  comparison is function-level, not a settled ledger entry.
- The quarantined-milk-to-cheese path was not driven at runtime (needs a dairy spill
  and an owned processing line); it is source-verified.
- `settle_elevator` hold bypass is source-verified only - no held grain lot existed in
  the seed-1 start state.
- No live model provider was invoked.

## Commands used

```
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 --script /dev/stdin   # get_market_channels
bun -e '<settledLotPriceCents + elevatorDryingFeeCents + elevatorScaleShrink probe>'
```
