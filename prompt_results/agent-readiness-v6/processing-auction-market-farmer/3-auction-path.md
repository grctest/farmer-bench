# 73 Stage 3 — Auction path

Verdict: **Functional with findings** (source-traced; runtime not re-probed). Seeded bids, reserve and fees are engine-derived and cash posts once; caller transport choice is a free uplift (PA-06) and unsold auctions discard gate state (PA-08).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock action=auction {herdId, headCount|head, transport?, transportHours?, premiumChannel?}` | `livestock.ts:82-96` order 81 `M/A/E`; action not in tool description or `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3258-3289`, dead export) but reachable via depth dispatch | `manageLivestockDepth` auction branch | `removeHeadAndValue(sold)`, movement `sale` on remainder | none (immediate cash; Night only inherits persisted herd) | head/value removed only on sold | result incl. bids/fees/`ignoredArgs` | debit cash / credit livestock_sales `netCents` once (`437-449`) | `tools/livestock/registry-livestock-depth.ts:261-486` | PA-06/08 |
| (engine) `auctionSale/auctionFeeSchedule/cullSettlementCents` | exported helpers | pure functions | none | n/a | n/a | fee schedule in result | breakdown in result | `engine/livestock-processing.ts:540-560,589-643,677-769` | Source-verified |
| `get_auction_quote` (livestock branch) | `quotes.ts:511-593` | quote handler | none | n/a | fixed draws, default cull reference | preview ≠ auction (PA-05) | none | `tools/registry/quotes.ts:570-591` | Misleading preview |

Trace (source-verified):
- Herd is addressed: `manageLivestock` resolves `herdId` before depth dispatch (`registry-livestock.ts:236-238,375-379` layered handlers; depth receives `herd/index`). Integer head enforced (`267-276`).
- Gate: `livestockSaleGate(..., allowImmatureLiveSale:true)` first (`277-301`), then cull-product lot hold (`302-316`). Caller bid/reserve/commission/shrink keys are echoed `ignoredArgs` (`378-384`); reserve is fixed `0.85 × book` (`399-401`), shrink fixed 2.5% (`408`), fees from `auctionFeeSchedule` with repeat-seller derived from prior sale/processing movements (`370-377`) and caller `premiumChannel` only raising commission.
- Bids: three seeded draws (`uniform(seed,'livestock',day,rngPhaseCoordinate(...,'auction',herd.id),i)`, `353-367`), spread via `auctionBidsForState`/`AUCTION_BID_SPREAD_FRACTION=0.16` (`livestock-processing.ts:44,475,1184`). Same phase+day retry reproduces bids; a different phase changes the coordinate — failed attempts are free (PA-08 note).
- Book value: catalog cull-product price × live weight × 0.74, condition factor, genetics adjustment, fallback `herd.valueCents/head` (`134-177`); sheep lots additionally grade-multiplied (`387-392`).
- PA-06: `transportCondition`/`transportHours` are caller-chosen (`329-352`) with no transport charge anywhere; `careful`+0h yields multiplier ≈1.02 vs standard+4h ≈0.97 (`livestock-welfare.ts:328-374`). Cull/send hardcode standard/4h.
- PA-08: unsold returns pre-gate `state` (`411-416`), discarding any evasion-fine state carried by `gate.state` on the allowed path; sold path uses `gate.state` ledger (`437-458`).
- Settlement in `auctionSale`: winning bid ≥ reserve else `RESERVE_NOT_MET` zero (`728-746`); `cullSettlementCents` applies commission+yardage and shrink once with transport multiplier (`747-768`).
