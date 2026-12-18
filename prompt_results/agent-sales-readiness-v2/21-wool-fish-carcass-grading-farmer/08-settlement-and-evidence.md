# Stage 8 · Settlement and evidence

**Lens question:** does a fixed-seed 365-day year show the value actually landing
in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works

Each animal-product leg was traced to a posted settlement (seed 1):

| Leg | Observed settlement | Standing |
|-----|---------------------|----------|
| Wool clip → `sell_product` | 56 lb grade C at 81 c/lb × 1.025 welfare = 4,649 c gross, 11 c friction, **4,638 c cash** | `recordSaleReputation('processor', …)` |
| Fish lot → `sell_fish` | 100 lb grade C at 425 c/lb = **42,500 c cash** | none |
| Layer → `send_to_processing` | 150 c receivable on `PROC-0-1-1`, settled to cash by `settleDueProcessing` | processor +2 |
| Pond structure | capitalised 400,000 c/acre; condition written down nightly and priced by NAV (`pondStructureConditionCents`) | — |
| Wool / fish lots | carried in inventory NAV until sold; `harvestFishPond` values the fish lot | — |

The value is not merely a notice: every leg above moves cash, a receivable, NAV
or standing. The failures are in *how much* and *whether the agent can reach it*,
not in whether the ledger settles.

## What is broken or missing

### F-03 (high) · The core sale tools do not advertise the arguments they require

`fallbackInputSchema` (src/farmbench/tools/registry.ts:435) builds a generated
tool's provider schema from `fallbackArgKeysFor`, then `mutationToolArgKeys`
(lines 392-413) keeps only keys whose words appear in the tool's
name/action/description. Three animal-product outlets name no quantity in their
description, so the required argument is filtered out of the advertised schema
(and no `required` array is emitted):

| Tool | Advertised keys (probe) | Handler read | Default / result |
|------|------------------------|--------------|------------------|
| `sell_product` | … `product`, `product_id`, … (no `qty`/`quantity`) | `qty`/`quantity` (registry-livestock-sales.ts:635) | 0 → `INVALID_SALE` |
| `sell_fish` | … `lot_id`, … (no `quantityLb`) | `quantityLb` (crop-animal-expansion.ts:685) | 0 → `INVALID_QUANTITY` |
| `send_to_processing` | … `species`, `herd_id`, … (no `head`/`headCount`) | `headCount` (markets.ts:1443) | 0 → `VALIDATION_ERROR` |

The dispatcher's validation schema is broader, so a caller that emits the key
anyway is accepted (the probes above did exactly that), but a provider that
respects the advertised closed schema cannot reach settlement for any of the
three tools.

**Fix:** name the quantity in each description, add the keys to
`TOOL_ARG_KEYS_BY_NAME`, and add required alternatives in
`REQUIRED_TOOL_ARGS` (`sell_product: [['quantity','qty']]`,
`sell_fish: [['quantityLb','quantity_lb']]`,
`send_to_processing: [['headCount','head']]`).

### F-19 (low) · The fish outlet has no buyer-standing or fee parity

`sellFish` (animal-enterprises.ts:1548-1654) posts `cash`/`livestock_sales`
directly and never calls `recordSaleReputation`, while `sell_product` records
processor reputation and `sell_product`'s tool wrapper charges
`spotSaleFrictionCents` (markets.ts:1095-1133). Fish sales move no standing and
pay no sale friction. If fish are meant to have a buyer relationship, this is a
missing effect; if not, it should be stated.

**Fix:** decide the fish buyer model and apply the same standing/fee seam, or
document the exception.

### F-20 (low) · Direct channels bypass their declared crop and capacity units for livestock products

`sell_direct` (src/farmbench/tools/registry/market-channels.ts:539-555) admits any
livestock product to any `direct` channel regardless of `channel.crop_ids`, and
the capacity/labour key uses `channelSaleUnit(channel, crop)`
(direct-channels.ts:37-42), which returns the channel's `capacity_unit` (e.g.
`bunch` for `florist_direct`) even when the lot is wool in pounds. A wool lot can
therefore be sold through the florist channel counted against a bunch capacity
and charged per-bunch labour minutes.

**Fix:** require the channel to declare the product (or explicitly wildcard it),
and book capacity/labour in the lot's unit.

### Evidence gap · No committed 365-day animal-enterprise artifact

The only committed fixed-seed year artifacts are crop/scripted-year ones:
`docs/reference/scripted-year-baseline.json` (seeds 1/2/3, 365 days,
`harvestedCropLots: 0`, three unprofitable attempts) and the 24-tick golden
canary. There is no reference artifact covering a wool clip, a fish grow-out, or
a carcass delivery across a season, so the loop's year-scale behavior rests on
the per-leg probes above rather than a replayable season record.

**Fix:** add one seeded animal-enterprise reference run (sheep clip + one pond
cycle + one processor delivery) to the reference-year harness.

### Note · Processing receivables settle one Night after the due day

In the seed-1 probe a processing item due on day 2 was still pending at the day-2
morning read and settled during the following Night pass. `runTick` advances the
clock before systems run, so `settleDueProcessing` compares against the
already-advanced day (market-system.ts:1124-1133). This is a one-day lag, not a
lost payment.

## Evidence

- Probes: seed 1, `/tmp/opencode/probe-settlement.ts` (wool + fish),
  `/tmp/opencode/probe-carcass.ts` (layer processor receivable),
  `/tmp/opencode/probe-schema.ts` (advertised tool keys).
- `src/farmbench/tools/registry.ts#fallbackInputSchema`,
  `#mutationToolArgKeys`, `#REQUIRED_TOOL_ARGS`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
- `src/farmbench/engine/animal-enterprises.ts#sellFish`
- `src/farmbench/engine/market-system.ts#settleDueProcessing`
- `docs/reference/scripted-year-baseline.json`
