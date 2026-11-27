# Stage 5: Nightly advance

## Claim under audit

Does `advanceMarketRhythmNight` have a live caller during the 365-day loop?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Night composition | source-verified | `runTick()` runs the canonical 16-system order and asserts invariants (`tick.ts:64-96`). `createFinanceSystem.run` calls `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` at `finance-system.ts:148`; `createMarketSystem.run` steps prices and settles limit orders at `market-system.ts:234-240,329`. |
| Caller | source-verified | `finance-system.ts:148` calls it every night after consultation/advice/manure passes. |
| Guard | source-verified | `market-rhythm.ts:88` returns unchanged state when rhythm state is absent. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Night | no direct tool | n/a | price mutation + appliedReports marker | finance Night composer | state persists; `runTick` invariants | notice per applied report | no direct ledger entry | `finance-system.ts#createFinanceSystem`, `market-rhythm.ts#advanceMarketRhythmNight` | source-verified |

## Verdict

**Fully functional (source).** Live nightly caller chain is source-verified. No runtime probe.

## Findings raised by this stage

### RPT-02 — Low — Report step is written only to `pricesCents`, not to `basePricesCents`

`advanceMarketRhythmNight` mutates `state.market.pricesCents` and `appliedReports` (`market-rhythm.ts:103-133`) but leaves `basePricesCents` unchanged, while `stepMarketPrices` uses `basePricesCents ?? pricesCents` as its prior (`:496`). The step therefore decays on the next evening close. This is consistent with a one-day announcement effect but is not stated in the docs.

**Fix:** Document the one-close decay in `events-markets.md`, and expose an `appliedAt` field in the notice so an agent can see which close carried the step.

**Positive regression:** A day-90 report notice names the close and the next evening reverts toward baseline.

**Negative regression:** A report step persists into later closes; test must fail after documentation fix.

## Regression scenarios

Positive: day 90 applies the planting-intentions step once. Negative: a second call on the same day is a no-op.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
