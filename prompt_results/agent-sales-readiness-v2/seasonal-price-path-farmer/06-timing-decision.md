# 6. Timing decision

**Question:** can the agent observe a pulse and place a sale whose realized close is the engine quote, not a passed-in number?

## Verdict

**Works with two real bounds.** `sell_spot` is an evening-phase tool that settles at the engine's state-derived quote, and the agent can pick the day. Two bounds reduce the "sell into the strongest close" edge: the quote used during evening is the previous day's close, and proceeds are capped at the lot's stored book value.

## Source trace

- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:123`) is gated `phase: 'E'`.
- The base quote is `marketPrice(state.market ?? createMarketState(), marketCropId)` at `markets-tool-sell-spot.ts:256-262`.
- The lot quote is re-derived through `settledLotPriceCents` (`market-sale-paths.ts:645`) using base, grade (`qualityAdjustedPriceCents`), buyer standing and any delivery-miss penalty.
- `sellSpotLot` (`markets.ts:951`) is called with `priceIsStateDerived = true` because the tool has already derived the price from persisted state.
- The latest close and its age are exposed on `get_observation`'s sale rows (`observe-views.ts:1574`, `quoteAgeDays`).
- The `place_limit_order` resting-price path is the only target-price tool; its schema is broken (see F3).

## Fixed-seed dispatcher probe (`--seed 1`, same 100 bu / 46,000c-book corn lot on each day)

Using `createRun({ seed: '1' })`, injecting the seeded market state for the target day and a synthetic corn lot with `valueCents: 46_000` (i.e. 460 c/bu), clock at that day's evening, and calling `sell_spot` through the real dispatcher:

| Day | Engine quote (c/bu) | `effectivePriceCentsPerUnit` | `grossRevenueCents` | `cashDeltaCents` |
|---|---|---|---|---|
| 150 (pre-harvest profile peak) | 450 | 450 | 45,000 | 44,887 |
| 225 (harvest profile peak) | 403 | 403 | 40,300 | 40,199 |
| 300 (post-harvest recovery) | 469 | 460 | 46,000 | 45,885 |
| 360 (late recovery) | 485 | 460 | 46,000 | 45,885 |

The harvest-to-recovery timing edge is real: holding the same lot from day 225 to day 300 changes gross proceeds from 40,300c to 46,000c (+5,700c per 100 bu, +5,686c net). `probes/probe-pulse-sale.ts` confirms the same pattern (day 150 → 45,000, day 225 → 40,300, best close day 117 quote 514 → gross 46,000).

## Bound 1 — the evening close is one day behind the quote you trade

Because `runTick` passes `completedClock`, the evening close for day D is written at the end of evening. During day D's evening, `market.pricesCents` is the day-(D-1) close. An agent that waits for a pulse to print must transact on the next day's evening at the new quote (which may have moved). The path is still observable as `lastClose`/`closeHistory` and `get_observation` publishes `quoteAgeDays`, so this is a documented lag rather than a bug, but the persona's "observe a pulse and sell into it" is off by one day.

## Bound 2 — proceeds are capped at the lot's book value

`settledLotPriceCents` (`market-sale-paths.ts:878-882`) computes:

```ts
const payable = bookValueIsCostBasisOnly
  ? gradeAdjustedMarketPriceCents
  : stateFactor > 1
    ? Math.round(basePrice * stateFactor)
    : Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents);
```

Harvest lots are booked at `crop.base_price.amount_cents * settledValueFactor - dockage` (`crop-completion-harvest.ts:1550`), i.e. the catalog base (~460c for corn), not the current market quote. Consequence for the seasonal-price-path farm:

- a close above the base (day 117 = 514, day 300 = 469, day 360 = 485) pays only the 460c book value;
- a close below the base (day 225 = 403) pays the lower market quote.

The strongest closes are therefore not capturable; the strategy's upside is avoiding the harvest discount and recovering to book value. This is the intended spot-sale anti-mint rule (see `prompts/sales-prompts/29-spot-sale-anti-mint-farmer.md`), but it must be understood as an explicit ceiling on this lens. Finding F2.

## Bound 3 — `place_limit_order` price schema is unusable

`probes/probe-limit-order-schema.ts` (`--seed 1`):

```json
{
  "publishedPriceCentsSchema": { "type": "number", "readOnly": true },
  "schemaFollowingCall": { "code": "VALIDATION_ERROR", "parkedId": null, "amountCents": null, "fillsAt": null }
}
```

An agent that follows the published schema (omitting the `readOnly` `priceCents`) fails; including `priceCents` is required by the handler. The resting target-price path therefore cannot be driven from the schema. Finding F3. (`probes/probe-limit-order-id.ts` shows the duplicate-id risk is fixed: a placed order gets `SCHED-0-1-0003`, not a collision with `SCHED-2`.)

## Evidence class

`runtime-probed` (seed 1 dispatcher timing probe, `probes/probe-pulse-sale.ts`, `probes/probe-limit-order-schema.ts`, `probes/probe-limit-order-id.ts`) + `source-verified` (tool definitions and settlement chain).
