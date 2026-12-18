# Stage 6 - Sale decision: can the agent observe the spike and sell at the engine-derived bumped close?

Design references: `lat.md/simulation.md#Phase clock` (phase-gated tools),
`lat.md/events-markets.md#Markets and prices` and
`lat.md/marketing-channels.md#Advice-led spot decisions`.

## What the agent can do

- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`)
  is declared `phase: 'E'` - evening only.
- Other crop outlets are `M/A/E`: `sell_direct`
  (`src/farmbench/tools/registry/market-channels.ts`), `settle_elevator`,
  `haul_load`, `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts`),
  `sell_product`, `sell_forage`, `send_to_processing`
  (`src/farmbench/tools/registry/markets.ts`), `settle_specialty_contract`
  (`src/farmbench/tools/registry/markets-specialty.ts`).
- Night is non-interactive (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`,
  `src/farmbench/runner/dispatcher.ts#invokeToolCore`), so no sale runs there.

## Timing reality

The close for day D is computed at the end of the evening phase. The spiked
`pricesCents` then persists until the next evening close, through night,
morning, afternoon and the following evening's agent turn (probe: at evening
day 2 the quote was still 610 while `spikeMultiplier` had reset to 1). The
practical window is therefore one full day after the spiked close:

- `sell_spot`: the next evening (exactly one evening turn per spike).
- `sell_direct`/`settle_elevator`/`sell_product`: morning and afternoon of the
  same day too.

The event duration of 4 ticks (one day) does not shorten the sellable window
because the price is only re-derived at the next evening close.

## Probe result

Seed 1, evening day 2, event spanning the close:

```
PLAIN  quote 462  sale OK  revenue 46200
ARMED  quote 610  sale OK  revenue 61000
```

So yes: when the event exists and a saleable lot exists, the agent can observe
the bump and sell at the bumped quote through the dispatcher.

## What is broken or missing for an AI agent

1. **No lever tells the agent to sell into the event.** The profit-opportunity
   table (`src/farmbench/engine/profit-opportunities.ts`) has generic
   `sell_spot` and `market_rhythm` rows but no price-event row, and the
   observation's `events` field carries no magnitude/window (Stage 1). The
   agent has to know the strategy from the prompt, not from the harness.
2. **The evening-only spot restriction plus the post-close timing makes the
   window implicit.** The agent reads the spiked close at night or later and
   must remember to sell the next evening; if it reads `spikeMultiplier = 1`
   (Stage 4) it may conclude the spike is gone. One missed phase loses the
   whole event.
3. **The default farm starts with no crop inventory.** The opening inventory is
   diesel, layer ration, straw bedding and spare parts (`src/farmbench/engine/scenario.ts`),
   so even on a spiking seed the agent needs a harvested lot before it can act;
   `harvestedCropLots` is 0 for all three scripted baseline seeds
   (`docs/reference/scripted-year-baseline.json`, committed artifact).
4. **The sale decision is not the edge on the primary path anyway.** See
   Stage 8: book value and the sell_spot spread decide the proceeds.

## How to fix

- Add a `price_event` opportunity row (or an alert) that names `sell_spot`,
  the crop, the close, the multiplier and the days remaining, gated on active
  spike + saleable lot.
- Surface the spike window and multiplier in the observation's event rows
  (Stage 1 fix) and keep `spikeMultiplier` consistent with the price (Stage 4).
- Consider admitting `sell_spot` in `M/A/E` like the other crop outlets, so
  the agent is not forced into a single phase.
