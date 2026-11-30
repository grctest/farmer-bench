# Stage 1 — Orientation (price-forecast marketer farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**; runtime not re-probed.

## Scope
`get_market_prices`, `manage_markets action=calendar|bid|weight`, `get_observation`: current prices, seasonal/report context, noisy bids, weight-class advice, inventory, delivery windows.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `marketRhythmToolEntries:20` with `manage_markets:24`; market reads in `markets.ts`/`observe.ts`. | source-verified |
| Reachable | Crop/species args validated by schema/aliases. | source-verified |
| Executed | `cashBidCents:137`, `weightClassAdvice:155` return read-only truth. | source-verified |
| Effective | `seasonalMarketFactor:433` reflects persisted price profiles; bids are seeded noise. | source-verified |
| Observable/recoverable | `buildObservation:2702` projects market context and enabling tools. | source-verified |
| Settled/durable | Read-only; market state persists in `state.prices`. | source-verified |
| Repeatable/economical | Pure reads; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_market_prices`, `manage_markets(action=calendar|bid|weight, crop?, weightKg?, species?)`.
- **Registration/availability:** `registry/market-rhythm.ts:20,24`; `TOOL_REGISTRY:579`, `availableToolsForState:715`.
- **Handler:** market-rhythm and market read handlers.
- **Engine mutation:** none.
- **Scheduler/Night caller:** Night `advanceMarketRhythmNight:83` and `stepMarketPrices:460` update prices.
- **Persisted state/invariants:** price profiles/last close; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** none at read time.
- **Exact symbols:** `src/farmbench/tools/registry/market-rhythm.ts:20,24,60,93`; `src/farmbench/engine/market-rhythm.ts:83,137,155`; `src/farmbench/engine/markets.ts:433,460`.

## Positive path
Open calendar/bid/weight reads on a report day; assert current prices and noisy bid disclosed.

## Negative / guard path
Request a bid for an unknown crop; assert validation rejection with no state mutation.

## Findings raised in this stage
None. PFM-09 (shock readout) is stage 5.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`. Historical stage analysis above is retained; no runtime probe was run.
