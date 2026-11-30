# Gate 08 — Valued and refused correctly

Forage lots, feed end use, and implement sale or collateral consume the same quality, moisture, safety, and condition truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spot, direct, feed, and auction tools share lot and machine truth | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` |
| Registration/availability predicate | Storage-kind gate refuses wrong-kind bales; bushel-only blocks misrouted | `src/farmbench/engine/forage-constants.ts#isForageStorageId` |
| Handler | Sale handlers price from persisted grade and price factor, not caller labels | `src/farmbench/engine/harvest.ts#foragePriceFactor` |
| Engine mutation | Rain grade, bale quality, and maturity factor compose the persisted value | `src/farmbench/engine/harvest.ts#forageGradeAfterRain`, `src/farmbench/engine/forage.ts#forageBaleQualityFactor`, `src/farmbench/engine/crop-quality.ts#forageMaturityFeedFactor` |
| Scheduler/Night caller | Night rot and heating regrade lots in place before any sale | `src/farmbench/engine/forage.ts#advanceForageNight` |
| Persisted state | Lot moisture/grade, DON-style safety flags, and machine condition | `src/farmbench/engine/forage.ts#forageLotSaleBlockReason` |
| Observation/alert | Blocked notices explain the exact sale/feed refusal reason | `src/farmbench/engine/forage.ts#forageBaleBlockedNotice` |
| Recovery action | Testing and storage moves change value only via persisted state | `src/farmbench/engine/forage.ts#testForageLot` |
| Buyer/disposal gate | Sale-block and blocked-result gates apply at feed, sale, and donation paths | `src/farmbench/engine/forage.ts#forageLotSaleBlockReason`, `src/farmbench/engine/forage.ts#isForageBaleBlockedResult` |
| Ledger/NAV settlement | Implement resale and auction haircut by condition without NAV compounding | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` |

Verdict: Fully functional

Evidence class: source-verified
