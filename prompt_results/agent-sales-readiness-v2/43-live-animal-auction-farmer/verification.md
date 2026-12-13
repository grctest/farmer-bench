# Verification - 43 live animal auction farmer

## Method

- Source-only audit. Runtime **not re-probed** (no dispatcher probe, no seeded
  run, no live model provider), per `prompt_results/_rerun/RULES.md`.
- Read `README.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`,
  `lat.md/livestock.md` (and the livestock-systems movement/processing section
  they reference), plus the cited source files.
- Live caller chains traced:
  - `manage_livestock` (`src/farmbench/tools/livestock/livestock.ts:92`) ->
    `manageLivestockDepth` (`src/farmbench/tools/livestock/registry-livestock.ts:416`)
    -> auction branch (`registry-livestock-depth.ts:268`) ->
    `auctionBidsForState` (`:414`) -> `auctionSale`
    (`src/farmbench/engine/livestock-processing.ts:677`) -> `cullSettlementCents`
    (`:595`) -> cash posting (`registry-livestock-depth.ts:461-480`).
  - `auctionFeeSchedule` (`livestock-processing.ts:540`) ->
    `AUCTION_BASE_COMMISSION_BPS` (`:47`) and
    `AUCTION_YARDAGE_CENTS_PER_HEAD` (`:50`).
  - `AUCTION_RESERVE_FRACTION` (`registry-livestock-depth.ts:89`) ->
    reserve (`:421`).
  - `get_auction_quote` (`src/farmbench/tools/registry/quotes.ts:527`) ->
    `auctionBidsFromPrice` (`:592`).
- Every finding cites a file/symbol pair and caller chain; probe expectations
  are source-traced because no probe ran.

## Environment

- No Input/output error (EIO) was encountered on any path in this prompt.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence limits

- Cash/herd deltas for reserve-met vs reserve-failed auctions were not measured
  at runtime; `07-probe.md` records the expected values.
- The absence of an unsold loss is a source fact (no ledger/notice write in the
  branch), not an observed run.
