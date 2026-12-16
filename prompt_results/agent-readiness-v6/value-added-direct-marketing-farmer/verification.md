# Verification - value-added / direct marketing farmer

## Checked this session (source-verified)

- `src/farmbench/engine/value-added-processing.ts:56` `PROCESSING_LINES`, `:625-639` `finishedGoodSaleGate` (`EXPIRED_PRODUCT` on spoiled/expired), `:739` `buildProcessingLine`, `:887` `processValueAddedBatch`, `:905` graded-lot expiry branch, `:1196` `advanceProcessingNight`.
- Call sites of `finishedGoodSaleGate`: `src/farmbench/engine/community.ts:429`, `src/farmbench/engine/market-system.ts:1619`, `src/farmbench/tools/registry/market-channels.ts:877`, `src/farmbench/tools/registry/markets-specialty.ts:967`, `src/farmbench/tools/registry/markets.ts:229`.
- `src/farmbench/tools/registry/markets-specialty.ts:698` `record_isolation` registration.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No value-added 365-day run.
- Raw supply, capital and shelf-life stages were traced from lat.md owners and named symbols rather than full handler reads.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
