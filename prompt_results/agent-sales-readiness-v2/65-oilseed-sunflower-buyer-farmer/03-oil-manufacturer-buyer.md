# Stage 3 — Oil-manufacturer buyer

Is there a live oil buyer channel that quotes ¢/lb and pays cash, or does the
lot fall to a generic elevator bushel quote?

## Probe

```sh
bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 1
```

Fixed seed: `1` (direction stable on `2`).
Observed ledger delta on the honest 2,000 lb sale: **cash +50,800 c**.

## Observed

`get_market_channels {cropId:'sunflower'}` lists a live `oil_crush` channel:
`name: "Sunflower oil manufacturer"`, `saleUnit: "lb"`, capacity 500,000 lb/day,
`headlinePremiumPct: 4`, `effectivePremiumPct: 2` (standing 50), `enablingTool:
"sell_direct"`.

Honest sale (`sell_direct {channel:'oil_crush', crop:'sunflower', quantity:2000,
lotId:'L-SUN-PROBE-1'}`):

| Field | Value |
|---|---|
| `ok` / `code` | `true` / `OK` |
| `saleUnit` | `lb` |
| `basePriceCentsPerUnit` | `25` |
| `priceCentsPerUnit` | `26` (25 × 1.02) |
| `quantity` | `2,000` lb |
| `revenueCents` | `52,000` |
| `labourCents` | `1,200` (0.02 min/lb × 1,800 c/h) |
| `cashDelta` | `+50,800` |
| `lotQtyBefore → after` | `6,000 → 4,000` lb |
| `remainingCapacity` | `498,000` |

The harvested `high moisture` lot (70,279 lb) sells through `oil_crush` at
`23 c/lb` (`25 × 1.02` = 26, then the 12% high-moisture haircut), revenue
`1,150,000 c` for 50,000 lb. That confirms the quote is the catalog 25 c/lb
and not a bushel literal (a 30-bu-style misread would have shown a price near
750 c/lb or 25 c/bu).

For comparison `spotQuoteForLot(state, 'L-SUN-1')` returns `25 c/lb`
(`marketPrice(market,'sunflower') = 25`), so the generic spot path is also
per-pound. `oil_crush` is the better outlet (+2% at neutral standing, no
contract) and is the one the prompt asks about.

## Verdict

**Works.** A live, catalog-driven oil manufacturer channel quotes and settles
in pounds into cash, with labour charged and inventory debited.

## Source symbols inspected

- `src/farmbench/catalog/data/markets/markets.json` (`oil_crush`)
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
  / `sell_direct` (`sell_direct` at 499; unit gate at 630; price at 1293;
  `sellSpotLot` at 1365)
- `src/farmbench/engine/direct-channels.ts#directSalePriceCents`
- `src/farmbench/engine/direct-channels.ts#channelSaleUnit`
- `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` (`sunflower: 25`)
- `src/farmbench/engine/markets.ts#marketPriceUnit` (`sunflower: 'lb'`)
- `src/farmbench/engine/markets.ts#spotQuoteForLot`

## Findings

- **HIGH (F2):** the channel pays, but every sale docks buyer standing by −2
  because no delivery booking is created (see stage 8 / findings).
- No price-basis defect: 25 c/lb reaches settlement.
