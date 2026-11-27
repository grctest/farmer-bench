# Stage 5: Market system wiring

## Claim under audit

Does `createMarketSystem` have a live nightly caller that steps prices every day?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Night composition | source-verified | `runTick()` runs the canonical 16-system order and asserts invariants (`tick.ts:64-96`). `createFinanceSystem.run` calls `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` at `finance-system.ts:148`; `createMarketSystem.run` steps prices and settles limit orders at `market-system.ts:234-240,329`. |
| `systems.ts` | source-verified | `createStandardSystems` pushes `createMarketSystem` at `:206` and `createFinanceSystem` at `:215`; dispatcher supplies catalog events at `runner/dispatcher.ts:404`. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Nightly step | no direct tool | registry n/a | `createMarketSystem.run` steps prices, applies events, settles limit orders | `runTick` markets slot before finance | `state.market` persists across tick/year | notices for spikes/fills | limit fills post ledger | `market-system.ts#createMarketSystem`, `tick.ts#runTick` | source-verified |

## Verdict

**Fully functional (source).** Live nightly caller chain is source-verified. No runtime probe.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: each evening updates `lastClose`. Negative: a non-evening phase is a no-op for prices.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
