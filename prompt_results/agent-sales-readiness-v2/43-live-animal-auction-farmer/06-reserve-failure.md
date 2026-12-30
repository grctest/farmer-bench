# Reserve failure

## Scope

Does a below-reserve auction leave the animal unsold and record a real loss in state or ledger?

## Verdict

**Broken twice over.**

1. **Unreachable through the public tool.** The caller cannot set a reserve
   (`reserveCentsPerHead` is in `ignoredArgs`), and the engine reserve is
   `round(base × 0.85)` while the seeded bid ladder is bounded to `[0.932, 1.068] × base`,
   so the winner always clears the reserve.
2. **Even if reached, no loss is recorded.** The handler returns
   `{ state, code: 'AUCTION_UNSOLD', data: result }` with the *input state unchanged*: no
   failed-sale fee, no ledger posting, no notice, no marker on the herd. `AUCTION_UNSOLD`
   is a known code outside the success list, so the dispatcher classifies it as `rejected`
   and the agent receives `sold:false` with all money fields zero.

## Proof the miss is unreachable (source-verified)

`engine/livestock-processing.ts:1196#auctionBidsAtSpread`:

```
bid = round(price × (1 + (draw − 0.5) × spreadFraction))
```

- `spreadFraction = auctionSpreadFractionForState(state)` = 0.136 at the default standing
  70 (`:506-520`).
- Each `draw` is a uniform in `[0,1)`, so every bid lies in `[0.932, 1.068] × price`.
- `reserveCentsPerHead = round(price × 0.85)` (`registry-livestock-depth.ts:422-424`).
- Therefore `min(bids) ≥ 0.932 × price > 0.85 × price = reserve` for every positive price
  (including the 1-cent floor: `round(0.932)=1 ≥ round(0.85)=1`).

The only `RESERVE_NOT_MET` path is the pure engine function called directly (unit tests).
Runtime probe:

```
FORCE_RESERVE {"ok":true,"code":"OK","sold":true,"net":355,
  "cashDelta":355,"ignored":["reserveCentsPerHead","commissionBps","shrinkPct"]}
DIRECT_UNSOLD {"sold":false,"reason":"RESERVE_NOT_MET","grossCents":0,...,"settlement":null}
```

Passing a 999,999,999¢ reserve still sold the animal on the engine reserve.

## Proof no loss would be recorded (source-verified)

`src/farmbench/tools/livestock/registry-livestock-depth.ts:434-439`:

```ts
if (!result.sold) {
  return { state, code: 'AUCTION_UNSOLD', data: result };
}
```

`state` is the unmodified input, `result.netCents = 0`, no ledger entry is posted and no
notice is written. Contrast with the machinery auction, which on a reserve miss:

- charges a flat failed-sale fee once (`machinery-auction.ts:365-400`), and
- writes a `not_sold` listing and a `MACHINE_AUCTION_UNSOLD` notice with
  `enablingTool: 'relist_machine_auction'` (`machinery-auction.ts:404-440`).

The lens requires "reserve failure must record a real unsold loss". On the livestock path
it records nothing.

## Missing for an AI agent

- No reachable reserve-failure outcome to learn from.
- No reserve value published in the result or quote, so the agent cannot reason about it.
- `AUCTION_UNSOLD` is a dead code path with no `enablingTool`.

## Fixes (file/symbol level)

1. `src/farmbench/tools/livestock/registry-livestock-depth.ts:434-439` — replace the
   pass-through return with a real settlement: post a once-keyed unsold fee
   (mirroring `machinery-auction.ts:365#failedSaleFeeCents`) as
   `losses` debit / `cash` credit, append an `AUCTION_UNSOLD` notice carrying
   `enablingTool: 'manage_livestock'` + `enablingArgs: {action:'auction'}`, and stamp the
   herd (e.g. `marketings`/`lastAuctionOutcome`) so the loss is observable.
2. `registry-livestock-depth.ts:422-424` — make the reserve reachable: either scale the
   reserve off a wider band (e.g. `AUCTION_RESERVE_FRACTION` above the top of the bid
   spread for low standing), or accept an engine-bounded `reserveBasis` argument
   (`'book' | 'premium'`) baked into the published band so a miss is possible without
   letting the caller mint revenue.
3. Add a regression test: a seed that produces a below-reserve lot must debit `losses` and
   leave `herd.head` unchanged; a second attempt must not double-charge.
