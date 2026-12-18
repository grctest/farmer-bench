# Stage 3 - Standing premium

**Status: advisory-only in effect.** The helper chain is wired, but the standing-scaled
premium is not the price a harvested bunch settles from.

`directPremiumPct` and `directSalePriceCents` must produce an engine-derived bunch price
that the sale settles from, with standing scaling the realised premium.

## Live-caller chain (source-verified)

- `src/farmbench/engine/direct-channels.ts#directPremiumPct` (`:87-93`) has exactly one
  caller: `#directSalePriceCents` (`:96-107`).
- `#directSalePriceCents` has exactly one production caller:
  `src/farmbench/tools/registry/market-channels.ts:1192-1196` inside `sell_direct`,
  passing `channelPremiumPct(channel.price_premium_pct)` and the blended
  `getBuyerStanding(state, 'florist_direct').score`.
- The resulting `channelPrice` is handed to
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` at
  `market-channels.ts:1204-1222`.
- `directPremiumPct` is exported through `public/engine-finance.ts` and
  `public/engine.ts`; the API barrel is its only other appearance (no second sale path).

## Probe P3 (on top of P0)

```sh
bun -e "$(cat <<'EOF'
# ...P0...
async function priceFor(valueCents, deliveryStanding) {
  const s = createSession({ ...run, state: {
    ...run.state, structures: [...run.state.structures, cooler],
    inventory: [...run.state.inventory, mkLot('FL-P', valueCents)],
    extendedSystems: { ...run.state.extendedSystems, marketSalePaths: { contracts: 0,
      ...(deliveryStanding === undefined ? {} : { counterpartyStanding: { florist_direct: deliveryStanding } }) } },
  } });
  const r = await invokeTool(s, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 10, lotId: 'FL-P' });
  return { price: r.data?.priceCentsPerUnit, standing: r.data?.standing, ok: r.ok };
}
console.log(JSON.stringify({ book50: await priceFor(65000), book100: await priceFor(65000, 100),
  zero50: await priceFor(0), zero100: await priceFor(0, 100) }));
EOF
)"
```

Pure-helper form:

```sh
bun -e "import { directPremiumPct, directSalePriceCents } from './src/farmbench/engine/direct-channels.ts';
console.log(directPremiumPct(18, 50), directSalePriceCents(650, 18, 50), directSalePriceCents(650, 18, 100));"
```

## Observed (seed `1` and `2`)

```
PREMIUM {"book50":{"price":650,"standing":50},"book100":{"price":650,"standing":75},
         "zero50":{"price":709,"standing":50},"zero100":{"price":738,"standing":75}}
PURE   9 709 767
NAV    opening 23076000 -> after sale 23075400  (delta -600 = labour only)
```

The same booked lot pays **650c/bunch at standing 50 and at standing 75**; only a
zero-book lot shows the premium (709 -> 738). The 18% headline is scaled to 9% at standing
50 and 18% at 100 - in the helper, correctly.

Ledger delta of the probed sale: cash `+5,900c` (6,500c gross - 600c labour), inventory
`-10 bunches`, NAV `-600c`; the standing-scaled premium contributes `0c`.

## Why the premium is swallowed

`settledLotPriceCents` takes `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`
for non-finished lots (`market-sale-paths.ts:681-709`). A harvested flower lot's book
value per unit is `base_price x quality.valueFactor x bookedHoursFactor`
(`crop-completion.ts:1585-1590`, booked by `harvest.ts#harvestToInventory:905-908`):

- flower `valueFactor` = `clamp(1 - GRADE_DISCOUNTS[grade], 0.35, 1)` <= 1
  (`crop-quality.ts:921-951`), and
- `flowerCutHoursValueFactor` is clamped to `[0.5, 1]` (`labor.ts:207-215`),

so book <= catalog base (650c), while a positive-premium quote is >= the market price.
The premium can only ever close the gap between a fallen market quote and the book; it
can never pay above the book. For a finished flower good the path is different:
`bookValueIsCostBasisOnly` is true for `processed_*` product ids
(`market-sale-paths.ts:556-559`), so the premium is payable there.

## Fixes

- Decide the intent. If book value is a true anti-mint cap, stop advertising an 18%
  premium for raw bunches and publish that direct premiums apply only to finished goods
  and zero-basis lots. If the florist premium is meant to pay, treat raw flower bunch
  value as a cost basis (pass `bookValueIsCostBasisOnly` for flower lots) so the
  engine-derived channel quote settles the sale, as it already does for finished goods.
- Add a regression that asserts the settled price moves with standing for a harvested
  bunch lot, not only for a zero-value lot.
