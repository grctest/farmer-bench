# Stage 12 — Unsellable and failed output (`cut_flowers`)

## Stage question
When a bunch lot is downgraded, ruined in a warm cooler, or rejected by the florist, does the benchmark define a fallback (lower-grade sale, contract fallback, diversion) and a hard stop rather than a cash mint? Do invariants prevent double-sale and rejecting-to-cash?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | florist, cull channel, `sell_direct`, disposal |
| Reachable | Pass | source-verified | cull lots reachable |
| Executed | Pass | source-verified | refusal + disposal handlers |
| Effective | Pass | source-verified | cull priced at −60% or paid disposal |
| Observable & recoverable | Pass | source-verified | `QUALITY_REFUSED` + enabling tool |
| Settled & durable | Pass | source-verified | ledger losses posting |
| Repeatable & economical | Partial | source-verified | disposal cost may exceed cull value |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Florist refuses cull-only, points to `sell_direct` | `src/farmbench/engine/flower-enterprise.ts:324-329` | source-verified | true |
| Leftover after partial sale is stamped cull | `flower-enterprise.ts:371-403` | source-verified | true |
| Paid disposal mints nothing | `flower-enterprise.ts:38,470-535` (`FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH=25`, posts to `losses`) | source-verified | true |
| Forced-sale disposal for refused lots | `src/farmbench/tools/registry/market-channels.ts:154-190` | source-verified | true |
| Contract fallback factor | `src/farmbench/engine/timing-curves.ts:1111` (`CONTRACT_FALLBACK_FACTOR=0.8`), `market-sale-paths.ts:339-344` | source-verified | true |
| Cull channel accepted grade | `markets.json:121-132` (`flower_cull` accepted `["cull"]`, premium −60%) | committed-artifact | true |
| Failed stand handled | `registry-work-order-harvest.ts:263-275` (`CROP_FAILED`, terminate before replant) | source-verified | true |
| Invariants validate flower cut ledger | `src/farmbench/engine/state/invariants.ts:1035-1070` | source-verified | true |
| Double-sale prevented | inventory lot consumed on sale (`flower-enterprise.ts:373-403` flatMap removes taken quantity) + lien guard (`market-channels.ts:716`) | source-verified | true |

## End-to-end trace
Warm/failed hold → Night downgrade to cull → `settle_florist_demand` returns `QUALITY_REFUSED` → `sell_direct` cull channel (−60%) or forced-sale disposal (`disposeFlowerLot`, 25¢/bunch to `losses`) → ledger → cash. Stand failure → `CROP_FAILED` → terminate → replant.

## Source-verified specifics
- A rejected lot cannot become cash: the only exits are a discounted cull sale or a paid disposal that posts a loss.
- Partial florist settlement culls the remainder in place, preventing a second premium sale of the same bunches.

## Gaps
- Disposal (−25¢/bunch cash) plus the cooler/labour overhead can make culling strictly costlier than the cull outlet's −60% price for low-grade lots; an economic tuning concern (stage 13), not a correctness defect.
