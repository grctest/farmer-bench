# Stage 5: Market wiring

## Claim under audit

Does `createMarketSystem` carry the event-adjusted close onto the live sale path?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Night composition | source-verified | `runTick()` runs the canonical 16-system order and asserts invariants (`tick.ts:64-96`). `createFinanceSystem.run` calls `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` at `finance-system.ts:148`; `createMarketSystem.run` steps prices and settles limit orders at `market-system.ts:234-240,329`. |
| Sale quote | source-verified | `marketPrice(state.market,crop)` reads `pricesCents` (`markets.ts:537-539`), consumed by `counterpartySalePriceCents` (`markets.ts:741-756`) and `sell_spot`. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Wiring | `sell_spot`, `place_limit_order` | registry gated | bumped close in `state.market.pricesCents` | markets Night system | persist | observation + notice | engine quote at sale | `market-system.ts#createMarketSystem`, `markets.ts#marketPrice` | source-verified |

## Verdict

**Fully functional (source).** The suspected missing wiring seam is stale (PS-02). No runtime probe.

## Findings raised by this stage

### PS-02 — Low — Suspected missing event→market wiring is stale

The prompt suspects no wiring from the price-spike multiplier to a sale. Source shows `createEventSystem` is pushed by `createStandardSystems` when `options.events` is supplied (`systems.ts:170-172`) and the dispatcher/facade supply `catalog.events` (`runner/dispatcher.ts:404`, `facade.ts:286`); `createMarketSystem` reads active spikes at `:225-233` and writes bumped closes at `:262-279`.

**Fix:** Update the prompt's suspected-seam note to cite `market-system.ts#createMarketSystem:225-279` as the live wiring.

**Positive regression:** A rolled `price_spike` produces a higher close that a sale consumes.

**Negative regression:** A rolled spike never reaches a sale; test must fail after doc fix.

## Regression scenarios

Positive: a spike-day sale uses the bumped close. Negative: a sale uses the prior close despite an active spike; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
