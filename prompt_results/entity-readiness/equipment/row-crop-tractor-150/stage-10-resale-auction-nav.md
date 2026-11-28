# Stage 10 — Resale, auction and NAV — Row-crop tractor (150 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: resale helpers | `engine/machinery.ts#resaleValueAtCondition:400`, `#realisticResaleValueCents:477` |
| source-verified: auction gross, 3% commission, 15,000¢ transport, 4%/yr to 0.4, ±10% noise, 7,500¢ fee | `engine/machinery.ts:1560,1711,1427,1429,1431,1441-1443,1435` |
| source-verified: fee posted at failed settlement, relist free; lien gate | `tools/registry/machinery-auction.ts:221-270,369-465` |

## Trace

`sell_machine`, `list/settle/relist_machine_auction` are single provider-visible entries with a lien-release gate and no buyer-supplied price. `auctionRealisedGrossCents` depreciates ~4%/yr to a 0.4 floor with ±10% `machinery.auction` noise; `auctionSettlement` nets 3% commission and 15,000¢ transport. The 7,500¢ fee posts once at `settle_machine_auction` on reserve failure and relisting is free (documented timing nuance, economically equivalent). Cash and NAV post once from a stable basis. Evidence class: **source-verified**; no dispatcher probe.
