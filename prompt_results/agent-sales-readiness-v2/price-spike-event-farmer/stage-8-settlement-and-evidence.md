# Stage 8: Settlement and evidence

## Claim under audit

Does a fixed-seed 365-day year show bumped price landing in cash/receivables/NAV?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Evidence chain | source-verified | spike → bumped `pricesCents` → engine quote → `sellSpotLot`/`settleLimitOrdersNight` → ledger + buyer standing. |
| Committed artifact | committed-artifact | `lat.md/events-markets.md#Markets and risks#Markets and prices` documents event overlay on unshocked close. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settlement | sale tools | registry gated | ledger + standing | markets Night | persist across tick/year | notices | cash + NAV + standing | `market-system.ts#settleLimitOrdersNight`, `scoreFarmRun` | source-verified |

## Verdict

**Technical support: functional.** **Economics: not verifiable** — no fixed-seed 365-day spike-timing probe was run, and whether seed 1 rolls a spike remains unprobed.

## Findings raised by this stage

### PS-01 — Medium — `spikeMultiplier` is persisted but never read after the event

`market-system.ts:275` writes `spikeMultiplier` onto `MarketState` (`markets.ts:57`), but repository search found no reader except its own construction and notice text (`:252,267,271,295`). After the event expires the next evening step recomputes prices from base/target, so the field is stale and cosmetic; an agent cannot query whether a spike is active from the market state alone.

**Fix:** Either remove the field or add an `activeEventIds`/`spikeActiveUntil` field consumed by `get_market_prices` and `buildObservation` so the agent can see the event window.

**Positive regression:** Observation during a spike reports an active `price_spike` and the multiplier used.

**Negative regression:** A stale `spikeMultiplier` remains after expiry with no event row; test must fail after fix.

## Regression scenarios

Positive: a seeded year shows higher cash on a spike-day sale. Negative: spike events have no cash effect; test must fail after a probe is authorized.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
