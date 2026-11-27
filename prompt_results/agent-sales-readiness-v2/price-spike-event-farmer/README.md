# Price-spike-event farmer — agentic readiness audit (v2)

This folder audits, from current source, whether an agent can play a full 365-day season whose entire edge is observing a seeded `price_spike` event and selling into the bumped evening close. The persona does not chase weather, agronomy or livestock: it needs the event to roll, the magnitude to be real, the close to be durably bumped, and the bumped quote to settle into cash/NAV/standing.

## Scope and method

- Grounded in `README.md` and non-test docs `[[lat.md/events-markets#Markets and risks#Events]]`, `[[lat.md/events-markets#Event magnitude and breadth]]`, `[[lat.md/marketing-channels]]`, `[[lat.md/weather#Climate regimes]]`, `[[lat.md/validity]]`, `[[lat.md/validity-evidence#Baselines]]`, `[[lat.md/tool-catalog]]`, `[[lat.md/tool-domains]]`, `[[lat.md/simulation#Tick ordering]]`, `[[lat.md/scoring#NAV and outcomes]]`.
- Opened every section-4 symbol (`events.ts#createEventSystem/#rollEvents/#isEventActive`, `events-breadth.ts#EVENT_MAGNITUDE_CEILING/#eventMagnitude/#stockOutImpact`, `market-system.ts#createMarketSystem`, `markets.ts#stepMarketPrices`, `observe.ts#buildObservation`, `registry/markets.ts` + `markets-tool-sell-spot.ts`, `input-schema-fallbacks.ts`) and traced all callers across `src/` and `tests/`.
- One fixed-seed probe attempted: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` failed with `EIO reading ".../cli/commands/verify-bundle.ts"`; a facade import failed on `catalog/loader.ts`. No live model provider was used; no result fabricated.

## Verdict

**Partially ready.** The event-to-sale chain is now substantially live: `price_spike` is catalog-backed, `createEventSystem` rolls it on any phase, the bump applies in every phase with severity scaling bounded by `EVENT_MAGNITUDE_CEILING`, and `sell_spot` settles the bumped engine quote into cash/NAV with caller prices rejected. The single most important gap is that the spike is a **one-tick event whose bump lingers in `pricesCents` only until the next evening close, with no event-level sale signal at the decision point** — the agent sees an elevated quote but no `price_spike` opportunity/enabling tool, and no published counterfactual proves the bump changed NAV.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Event summary and market price reads work; no spike-specific enabling tool. |
| 2. Event rolling | [stage-2-event-rolling.md](stage-2-event-rolling.md) | Catalog `price_spike` rolls on any phase via a live Night/facade system. |
| 3. Event magnitude | [stage-3-event-magnitude.md](stage-3-event-magnitude.md) | Ceiling now live and severity-scaled, but the bump is blanket across all crops. |
| 4. Close update | [stage-4-close-update.md](stage-4-close-update.md) | Bump applied to `pricesCents` in every phase; unshocked `basePricesCents` preserved. |
| 5. Market wiring | [stage-5-market-wiring.md](stage-5-market-wiring.md) | Live market system carries the bumped close to the quote path. |
| 6. Sale decision | [stage-6-sale-decision.md](stage-6-sale-decision.md) | Engine quote used; event alert outlives bump window and lacks `enablingTool`. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Full alias set rejected; fallback schema still advertises `priceCents`. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash/receivables/NAV real; no spike counterfactual, seed 1 unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09, resolved-since-v1 list, fix order. |

## Cross-cutting facts

- `price_spike` is a catalog event with `annual_probability:0.2`, `duration_ticks:1`, `severity:'low'` (`catalog/data/events/events.json:31-39`); `[src/farmbench/engine/events.ts#createEventSystem]` (`events.ts:231-313`) rolls all catalog events per phase tick with `tickProbability = 1-(1-p)^(1/1460)` (`:248-285`). `[[lat.md/events-markets#Markets and risks#Events]]`
- `[src/farmbench/engine/market-system.ts#createMarketSystem]` (`market-system.ts:123-205`) reads active spikes (`:150-158`), computes `spikeMultiplier` from `eventMagnitude`/`EVENT_MAGNITUDE_CEILING` (`:171-186`) and overlays it on `basePricesCents` (`:187-201`). `[[lat.md/events-markets#Event magnitude and breadth]]`
- `EVENT_MAGNITUDE_CEILING = 1.5` (`events-breadth.ts:70`) and severity magnitude (`events.ts:79-97`); `tests/unit/engine/p0-markets-core-integrity.test.ts:337-382` asserts the bump in all four phases, the ceiling and severity sensitivity.
- `stepMarketPrices` (`markets.ts:364-438`) only advances a close on `phase === 'evening'` (`:377`) and uses `basePricesCents` as its unshocked prior (`:400,435`), so event bumps do not compound into mean reversion.
- Sale path: `sell_spot` (`markets-tool-sell-spot.ts:103-673`) → `counterpartySalePriceCents` (`market-system.ts:890-904`) → `sellSpotLot` (`markets.ts:567-681`) → `recordSaleReputation` (`reputation.ts:154-161`) → NAV (`observe.ts:1273`). `[[lat.md/finance#Ledger]]`
- Evidence: `docs/reference/scripted-year-baseline.json:14-44` — seed 1 −470,673c unprofitable, seeds 2/3 profitable; no spike scenario. `[[lat.md/validity-evidence#Baselines]]`
