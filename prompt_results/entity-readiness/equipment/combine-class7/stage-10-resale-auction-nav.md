# Stage 10 — Resale, auction and NAV — Combine (used class 7)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: resale helpers and starting 5,500,000¢ value consumed by NAV | `engine/machinery.ts#resaleValueAtCondition:400`, `#realisticResaleValueCents:477`; `catalog/data/equipment.json#starting_fleet` |
| source-verified: auction 3%/15,000¢/4% to 0.4/±10%/7,500¢ fee | `engine/machinery.ts:1560,1711,1427,1429,1431,1441-1443,1435` |
| source-verified: fee at failed settlement, free relist; lien gate | `tools/registry/machinery-auction.ts:221-270,369-465` |

## Trace

Sale/auction tools are single provider-visible entries with a lien-release gate and no buyer price. `auctionRealisedGrossCents` depreciates ~4%/yr to 0.4 with ±10% noise; `auctionSettlement` nets 3% commission and 15,000¢ transport. The 7,500¢ fee posts once at failed settlement with free relisting (documented timing nuance). The 5,500,000¢ starting value is a state basis consumed by NAV; cash and NAV post once. Evidence class: **source-verified**; no dispatcher probe.
