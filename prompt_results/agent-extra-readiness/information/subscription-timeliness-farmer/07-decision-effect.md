# 07 — Decision effect

Question: does the fresher, tighter reading change a work order or settled outcome?

## Contract

`lat.md/information-programs.md#Sensors and subscriptions` says subscriptions
reduce uncertainty; `lat.md/information-programs.md#Advice and rumours` says a
fresh price signal can move a `sell_spot` quote only inside
`ADVICE_SALE_PRICE_CAP_BPS`, and that only a delivered signal is
decision-usable.

## Live consumer chains

- **Spot sale price** — `sell_spot`
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:150–197`) resolves
  the `signalRef` via `adviceSaleDecision` and rejects wrong subject/stale
  signals; at `markets-tool-sell-spot.ts:702–714` it applies
  `adviceSalePriceMultiplier(signal, price)` (`market-advice.ts:565–586`),
  bounded by `capBps`. The sale memo records the signal
  (`adviceSaleMemo`, `market-advice.ts:546`).
- **Work-order weather gate** — `registry-work-orders.ts:1019,1033–1160`
  consumes delivered `storm`/`frost` signals (`frostHarvestGate` uses the
  fidelity-scaled observed value; `storm` uses the persisted binary
  `topicData`).
- **Contract rails** — `markets.ts:977` uses `adviceBasisLockDecision`;
  `marketing-contracts.ts:872` uses `adviceHtaDecision`.

## Runtime probe (seed 1)

`probes/probe-subscription-loop.seed1.out` → `decisionEffectWithSubscription`
and `decisionEffectWithoutSubscription`:

| Metric | Without `market_news` | With `market_news` |
|---|---|---|
| signal delivered after day 1 | no | yes (`observedAt: day 1`) |
| delivered observation | `454.54 ± 170.5` (day 2) | `476.92 ± 116.25` (day 1) |
| `get_advice(signalRef)` day 2 | `NOT_FOUND` | `OK`, `value: 476.92` |
| engine price | `462 c/bu` | `462 c/bu` |
| `adviceSalePriceMultiplier` | n/a (no signal yet) | `1.01` |
| effective sale price | `462 c/bu` | `467 c/bu` |

The seeded run shows a real, engine-owned price move of 5 c/bu (capped at the
published 100 bps) that only exists because a delivered, subscribed signal is
present a day earlier. Without the subscription the same request cannot be
consumed until day 2.

## Limits of the evidence

- The probe could not execute a literal `sell_spot` settlement on day 1 because
  the starting farm has no harvested corn lot; the link from the delivered
  signal to the settled price is verified by the live caller chain
  (`sell_spot → adviceSaleDecision → adviceSalePriceMultiplier`) plus the
  engine-level multiplier applied to the same delivered signal. A fuller
  end-to-end sale probe would need a harvested lot.
- Weather-driven work orders (`storm`/`frost`) cannot be driven by
  `weather_premium` because the weather advice path is blocked by F-01.

## Verdict

**Works for the price-signal rail, with one blocked rail.** The subscribed
signal changes a real decision input (price multiplier and delivery day) and
the consumer is live. The weather-gate rail is unreachable through the
subscription (F-01).

## Evidence class

- `doc-verified` — `lat.md/information-programs.md#Sensors and subscriptions`,
  `#Advice and rumours`.
- `source-verified` — `markets-tool-sell-spot.ts:150–197,702–714`,
  `market-advice.ts#adviceSaleDecision`,
  `#adviceSalePriceMultiplier`, `registry-work-orders.ts:1033–1160`.
- `runtime-probed` — `probes/probe-subscription-loop.seed1.ts` (seed 1).

