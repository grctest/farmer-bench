# Capacity

Confirm the buyer band limits the quantity the agent can sell, not just a displayed label.

## Buyer channel capacity (works)

- `buyerChannelGate` ([`apiary-quality.ts:1082`](/workspace/farmer-bench/src/farmbench/engine/apiary-quality.ts:1082)) returns `allowed`, `saleableLb` and `code` from the band cap.
- `sellLivestockProduct` assigns `channelCapacityLb` from the authoritative band — preferred 2000, reliable 500, watch 100 — and calls the gate before any ledger write ([`registry-livestock-sales.ts:1225-1276`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:1225)).
- Probe (seed 1):

| Band | Ask | Result |
|---|---|---|
| watch (derived 54) | 100 lb | OK, 500c/lb |
| watch | 101 lb | `BUYER_CHANNEL_CAP`, `saleableLb: 100`, cash 0 |
| preferred (year 5, 10 delivered) | 2000 lb | OK, 530c/lb, cash 1,057,350c |
| preferred | 2001 lb | `BUYER_CHANNEL_CAP`, `saleableLb: 2000`, cash 0 |
| forged preferred on watch-derived state | 200 lb | `BUYER_CHANNEL_CAP`, band `watch`, `saleableLb: 100` |
| suspended | 10 lb | `BUYER_SUSPENDED`, cash 0 |

So the band is a real quantity limit on the sale tool, not a label.

## Harvest/extraction capacity also binds

- `harvestCapacity` ([`apiary-quality.ts:1032`](/workspace/farmer-bench/src/farmbench/engine/apiary-quality.ts:1032)) caps extraction at `DEFAULT_EXTRACTION_CAPACITY_KG` 200 ([`apiary-quality.ts:20`](/workspace/farmer-bench/src/farmbench/engine/apiary-quality.ts:20)) and storage at 500 kg per unbooked colony. A single honey harvest therefore yields at most ~440 lb (probe: 100 kg → 220 lb; 300 kg → 440 lb harvested).
- The preferred-channel 2000 lb cap can only be reached by booking extra extraction capacity via `manage_bees action=stand_upkeep` (`extraExtractionKg`, [`registry-apiary-upkeep.ts:344`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-apiary-upkeep.ts:344)), or by accumulating several days' lots. That tool is not advertised in the honey observation.
- There is no cumulative channel quota: the agent can sell 100 lb at watch, then 100 lb again the same day. The band cap is per-sale, not per-season (documented as "per sale").

## What is broken/missing

1. **The observation publishes the wrong cap.** `honeyCapacity.buyerChannelCapacityLb` is `DEFAULT_BUYER_CHANNEL_LB` = 500 ([`observe-views.ts:2558`](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:2558); [`observe-views-slices.ts` budget](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:116)), not the band cap the sale enforces (100/500/2000). `lat.md/enterprise-economics.md:27` repeats the fixed 500 figure.
2. **`get_apiary_quality` and `manage_bees action=standing` do not publish the channel cap** or the `stand_upkeep` booking route, so an agent cannot learn the cap before a sale unless it reads the source.
3. **A stale persisted band can silently shrink an otherwise valid sale** (see [03-standing-and-gate.md](03-standing-and-gate.md)): probe `probe4` showed a derived preferred account capped at `saleableLb: 100` because harvest had written watch.

## Fix

- Add one `buyerChannelCapacityLb(band)` helper next to `buyerChannelGate` and use it in the sale, `honeyCapacity`, `get_apiary_quality` and the docs.
- Put the cap and the `manage_bees action=stand_upkeep` enabling hint into the honey-buyer observation row.
- Decide and document whether the channel cap is per sale or per season; the current source comment says "per sale" but the name `channelCapacityLb` invites a quota reading.
