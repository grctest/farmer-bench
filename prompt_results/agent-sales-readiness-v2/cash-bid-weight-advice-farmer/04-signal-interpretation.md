# Stage 4 — Signal interpretation

> Can the agent combine bid and advice into a concrete sell decision for a
> specific lot?

**Answer: only by hand, and two of the published fields actively break the
hand-off.** There is no combined decision object, the bid's `crop` cannot sell an
aliased lot, and the weight advice's `species` cannot be forwarded to its own
enabling tool.

## What the design docs claim

- `lat.md/events-markets.md#Market report rhythm`: the lot-bound bid returns
  "the settleable quote, unit, spread and `sell_spot` action"; the herd-bound
  weight read "points sell advice to `send_to_processing`".
- `lat.md/marketing-channels.md#Advice-led spot decisions`: a fresh persisted
  price signal can shift `sell_spot`'s quote by at most
  `ADVICE_SALE_PRICE_CAP_BPS`; stale/forged/non-price references never move
  settlement.

## What the code actually does

- The bid and weight branches are separate `switch` cases of one tool
  (`src/farmbench/tools/registry/market-rhythm.ts`, lines 79–171 and 173–267).
  Each returns its own object; nothing joins them and no `signalRef` is written.
- `src/farmbench/engine/market-advice.ts#adviceSaleDecision` resolves only
  persisted information-network signals. `market-advice.ts` imports
  `market-rhythm.ts` only for `supplyShockReadContext` (line 27); there is no
  weight/bid signal writer. So `sell_spot { signalRef }` cannot consume either
  market-rhythm output.
- The lot-bound bid's `crop` is `spotQuoteForLot(...).crop`, and
  `src/farmbench/engine/markets.ts#spotQuoteForLot` sets `crop =
  marketCrop(lot.productId)` (line 862). `marketCrop` maps `corn_early → corn`
  and `winter_wheat → wheat` (lines 770–774). But
  `src/farmbench/engine/markets.ts#sellSpotLot` requires
  `lot.productId === crop` (lines 980–989).
- The weight branch normalizes species through `marketRhythmSpecies` and returns
  that normalized value (lines 206, 249–266).

## Live-caller chain (the broken hand-off)

```
manage_markets action=bid lotId=L-PROBE-EARLY
  -> spotQuoteForLot -> crop = marketCrop('corn_early') = 'corn'
  -> returns { crop: 'corn', enablingTool: 'sell_spot' }
sell_spot { crop: 'corn', lotId: 'L-PROBE-EARLY' }
  -> sellSpotLot (engine/markets.ts:932) -> lot.productId 'corn_early' !== 'corn'
  -> RangeError caught by the tool -> INVALID_SALE { message: 'insufficient corn inventory' }
```

and

```
manage_markets action=weight herdId=H-PROBE-CATTLE
  -> { species: 'cattle', enablingTool: 'send_to_processing' }
send_to_processing { herdId: 'H-PROBE-CATTLE', species: 'cattle' }
  -> VALIDATION_ERROR { actualSpecies: 'beef_cow_calf' }
```

## Fixed-seed probes (`--seed 1`)

```
bid on corn_early lot: crop 'corn', spotQuoteCentsPerUnit 400, bidCents 395
sell_spot crop=corn       -> INVALID_SALE {"message":"insufficient corn inventory"}
sell_spot crop=corn_early -> OK revenue 4000, price 460, effective 400

weight advice: species 'cattle', advice 'sell', enablingTool 'send_to_processing'
send {herdId, species:'cattle', headCount:1} -> VALIDATION_ERROR actualSpecies beef_cow_calf
send {species:'cattle', headCount:1}         -> INSUFFICIENT_INVENTORY
send {herdId, headCount:1}                   -> OK PROC-0-1-1
```

## What works

- The lot-bound bid does return the settleable quote, unit, spread, lot id and
  an enabling tool, so an agent that ignores `crop` and passes the lot's own
  product id can sell.
- The weight advice carries `herdId` and `weightSource: 'herd-state'` when a
  herd was named, so the bare `herdId` hand-off works.
- `sell_spot` rejects a `signalRef` that is stale, forged or grounded in a
  different crop before cash moves (`markets-tool-sell-spot.ts`, lines 154–193).

## What is broken or missing for an AI agent

1. **No combined decision surface** (`F-SIGNAL-1`, medium). The agent must make
   two calls, reconcile two vocabularies, invent a quantity and a limit, and
   estimate net proceeds itself.
2. **Bid `crop` is a market alias, not a sale id** (`F-SIGNAL-2`, medium). For
   `corn_early`/`winter_wheat` lots the returned `crop` fails in `sell_spot`.
   The same normalized field is returned by `get_spot_quote`, so the bug is not
   unique to `manage_markets`.
3. **Weight `species` is a marketing class, not a sale id** (`F-WEIGHT-1`).
4. **No quantity, limit or net-proceeds recommendation** (`F-SIGNAL-3`, low).
   The bid is not turned into an order; the advice is not turned into a head
   count or payout.

## Fix

- Return a typed `decision` block from both branches:
  `{ intent: 'sell'|'wait'|'finish', tool, args, expectedGrossCents,
  expectedNetCents, basis: 'advisory', settlementAuthority: false }`, with
  `args` using the outlet's real vocabulary (`crop: lot.productId`,
  `species: herd.speciesId`).
- Use the raw lot product id in every sale-facing quote field, or add
  `saleCropId` beside the normalized `marketCropId`.
- If the signals should feed the advice-led spot path, persist them as advice
  signals with a bounded cap and let `adviceSaleDecision` resolve them.

## Evidence

| Claim | Evidence | Kind |
|---|---|---|
| Separate branches, no shared decision object | `tools/registry/market-rhythm.ts` 63–271 | source-verified |
| No market-rhythm signal reaches `sell_spot` | `engine/market-advice.ts` imports only `supplyShockReadContext` (line 27) | source-verified |
| Lot crop is normalized | `engine/markets.ts` 770–774, 862 | source-verified |
| Sale requires the raw product id | `engine/markets.ts#sellSpotLot` 980–989 | source-verified |
| Species mismatch | `tools/registry/markets.ts` 1489–1517 | source-verified |
| Probe outputs | seed 1 dispatcher calls above | runtime-probed |
