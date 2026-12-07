# Stages 7–8: blacklist and evidence

## Stage 7 — Blacklist (`buyerChannelGate`)

**Verdict: partial / stale premise.**

`buyerChannelGate` (`src/farmbench/engine/apiary-quality.ts:963-993`) is a pure honey-channel capacity gate: it takes a `band`, `quantityLb`, `channelCapacityLb` and `premiumPct`, returns `allowed`, `code` (`BUYER_OK`/`BUYER_SUSPENDED`/`BUYER_CHANNEL_CAP`), `saleableLb` and `priceMultiplier`. Its only caller is the honey sale in `registry-livestock-sales.ts:1004`, where `band` is the *derived apiary buyer band* (`derivedApiaryBuyerStanding(state).band`, `:986-1009`), cross-checked against the worst band.

It is **not** the general counterparty blacklist gate. General outlets use `buyerStandingBlock` (`buyer-standing.ts:148-155`), which returns `BUYER_SUSPENDED` with `enablingTool: 'appeal_contract_default'` when the counterparty is blacklisted. That block is enforced at spot/elevator/processor/direct/forward/coop/finished-good outlets (e.g. `markets.ts:166`, `markets-tool-sell-spot.ts:201,322`, `market-channels.ts:436`, `advanced-systems.ts:638`).

Is a blacklisted buyer "truly removed"? For general outlets, yes (structural block). For the `blacklistedBuyers` list specifically: it is only populated by the unreachable buyer-default branch (`marketing-contracts.ts:941`), and removed by a granted appeal (`market-channels.ts:306-310`). A buyer can still become blacklisted through the score band (< 15), which is reachable via repeated negative hits.

## Stage 8 — Settlement and evidence

**Verdict: not verifiable at runtime.**

- Price and terms effects are source-verified and post through real sale/contract calculations (stage 3–4).
- The blacklist-via-default loop is not reachable end-to-end (stage 5–6).
- A fixed-seed 365-day run showing reputation value in NAV/cash is **not re-probed**.
