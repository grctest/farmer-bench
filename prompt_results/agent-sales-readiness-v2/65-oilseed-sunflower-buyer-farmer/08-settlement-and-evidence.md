# Stage 8 — Settlement and evidence

Does a fixed-seed year show the value actually landing in cash, receivables,
NAV or buyer standing, or is the mechanic cosmetic?

## Probe

```sh
bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 1
bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 2
```

Fixed seeds: `1` and `2` (results identical after dropping `stateHash` /
`navCents`).
Observed ledger delta (seed 1, honest sale): **cash +50,800 c**, inventory
**6,000 → 4,000 lb**, buyer standing **50 → 48**, `directSales`
`{"oil_crush:sunflower:lb:0:1": 2000}`.

## Observed settlement

- Cash: `+50,800 c` = gross `52,000 c` (2,000 lb × 26 c/lb) minus `1,200 c`
  direct-market labour. This is a real balanced ledger posting
  (`sellSpotLot` + labour ledger entry), not a notice.
- Inventory: the named lot is debited by 2,000 lb (`L-SUN-PROBE-1` 6,000 →
  4,000).
- Buyer standing: `counterpartyStanding.oil_crush` becomes 48; the sale
  response reports `standing: 50, nextStanding: 48`.
- Harvested-lot sale: 50,000 lb at 23 c/lb on `oil_crush`, revenue 1,150,000 c,
  labour 30,000 c, `saleUnit: lb` — the full harvest → oil-buyer chain serves
  cash.
- NAV follows the cash/inventory change (the dispatcher reports `navCents`);
  the same direction is observed on seed 2.

## What is cosmetic or broken

- **Buyer standing never scores an on-time sale (F2).** `sell_direct` creates
  no `scheduled` delivery booking, so `directDeliveryOutcome` short-circuits at
  `channelBookings.length === 0` to `deliveredOnTime: false`
  (`direct-channels.ts:186`). `directStandingDelta(true, false)` is −2, so the
  +2 on-time credit is unreachable. Every `oil_crush` sale ratchets standing
  down; the later blended scores (51, 52) only rise because repeated-sale
  reputation grows.
- **Capacity readout is stale (F1).** After the 2,000 lb sale the response's
  own `remainingCapacity` is `498,000`, but `get_market_channels` reports
  `soldToday: 0`, `remainingCapacity: 500,000`. The reader and writer disagree
  on the counter key (`oil_crush:sunflower:lb` vs
  `oil_crush:sunflower:lb:0:1`).
- **Discovery is weak (F3).** `buildObservation` reports `enablingTool:
  "sell_spot"` for the sunflower lot, omits the oil channel terms, and the
  4-lot observation slice can hide the harvest lot entirely.

## 365-day season gap

Per the operational note, no 365-day tick loop was run (the engine's full-day
loop is slow and the prompt caps runtime). The fixed-seed dispatcher probes
prove every settlement stage end to end; the whole-year season result is
recorded as an unverified gap, not a pass.

## Verdict

**Works at the dispatcher/settlement level (fixed seed 1 and 2); the full
365-day season is an unverified gap; buyer standing and the capacity readout
are broken.**

## Source symbols inspected

- `src/farmbench/tools/registry/market-channels.ts#sell_direct` (settlement
  posting at 1365-1450; standing at 1415-1450; return at 1470-1505)
- `src/farmbench/engine/markets.ts#sellSpotLot`
- `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome`,
  `#directStandingDelta`
- `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `#recordBuyerSale`
- `src/farmbench/tools/registry/quotes.ts#get_market_channels`
- `src/farmbench/engine/observe.ts#buildObservation`
