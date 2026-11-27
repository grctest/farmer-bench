# Stage 1: Orientation

## Claim under audit

Does an observation tool expose active events and the current evening close before any sale?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Tool registry plumbing | source-verified | `TOOL_REGISTRY` asserts name uniqueness at module load (`tools/registry.ts:578-644`); `providerVisibleTools()` filters placeholders (`:736-738`); `exportToolSchemas()` emits closed schemas (`:802-834`); `availableToolsForState()` filters phase/availability/domain (`:714-733`). |
| `get_market_prices` | source-verified | `tools/registry/observe.ts:831-836` returns market state including `pricesCents`/`lastClose`. |
| Event observation | source-verified | `summarizeEventBreadth`/`eventStage` are observation helpers (`events-breadth.ts:76-100,160-181`) surfaced through observation views. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Orientation | `get_market_prices` + observation event rows | phase `*` | read-only | none | read-only | close + staged events | none | `observe.ts:831`, `events-breadth.ts#summarizeEventBreadth` | source-verified |

## Verdict

**Partially functional.** Close and event rows are observable, but market state's `spikeMultiplier` has no reader (PS-01). No runtime probe.

## Findings raised by this stage

### PS-01 — Medium — `spikeMultiplier` is persisted but never read after the event

`market-system.ts:275` writes `spikeMultiplier` onto `MarketState` (`markets.ts:57`), but repository search found no reader except its own construction and notice text (`:252,267,271,295`). After the event expires the next evening step recomputes prices from base/target, so the field is stale and cosmetic; an agent cannot query whether a spike is active from the market state alone.

**Fix:** Either remove the field or add an `activeEventIds`/`spikeActiveUntil` field consumed by `get_market_prices` and `buildObservation` so the agent can see the event window.

**Positive regression:** Observation during a spike reports an active `price_spike` and the multiplier used.

**Negative regression:** A stale `spikeMultiplier` remains after expiry with no event row; test must fail after fix.

## Regression scenarios

Positive: during a spike, observation shows the event row and a bumped close. Negative: no event information is surfaced.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
