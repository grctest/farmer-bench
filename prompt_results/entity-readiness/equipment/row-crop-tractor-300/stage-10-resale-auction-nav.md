# Stage 10 — Resale, auction and NAV — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: resale helpers | `engine/machinery.ts#resaleValueAtCondition:400`, `#realisticResaleValueCents:477` |
| source-verified: auction 3% commission/15,000¢ transport/4% to 0.4/±10%/7,500¢ fee | `engine/machinery.ts:1560,1711,1427,1429,1431,1441-1443,1435` |
| source-verified: fee at failed settlement, relist free; lien gate | `tools/registry/machinery-auction.ts:221-270,369-465` |

## Trace

Sale/auction tools are single provider-visible entries with a lien-release gate and no buyer price. `auctionRealisedGrossCents` depreciates ~4%/yr to 0.4 with ±10% noise; `auctionSettlement` nets 3% commission and 15,000¢ transport. The 7,500¢ fee posts once at failed settlement with free relisting (documented timing nuance). Cash and NAV post once from a stable basis. Evidence class: **source-verified**; no dispatcher probe.
