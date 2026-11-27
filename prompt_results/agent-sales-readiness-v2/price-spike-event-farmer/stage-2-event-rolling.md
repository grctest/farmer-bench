# Stage 2: Event rolling

## Claim under audit

Does `createEventSystem` roll a seeded `price_spike` in a default `--seed 1` run?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `createEventSystem` | source-verified | `events.ts:290+` wired by `createStandardSystems` when `catalog.events` is supplied (`systems.ts:170-172`, `dispatcher.ts:404`). |
| `rollEvents` | source-verified | `events.ts:131-161` rolls four entries including `price_spike` with `severity:'low'` on the `events` stream. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Rolling | no direct tool | n/a | `rollEvents` records events into state | events tick system | `state.events` persists | stage/alerts from `eventStage` | no direct ledger | `events.ts#createEventSystem`, `#rollEvents` | source-verified |

## Verdict

**Fully functional (source).** Rolling and wiring are source-verified; whether seed 1 actually rolls a spike was not probed.

## Findings raised by this stage

### PS-02 — Low — Suspected missing event→market wiring is stale

The prompt suspects no wiring from the price-spike multiplier to a sale. Source shows `createEventSystem` is pushed by `createStandardSystems` when `options.events` is supplied (`systems.ts:170-172`) and the dispatcher/facade supply `catalog.events` (`runner/dispatcher.ts:404`, `facade.ts:286`); `createMarketSystem` reads active spikes at `:225-233` and writes bumped closes at `:262-279`.

**Fix:** Update the prompt's suspected-seam note to cite `market-system.ts#createMarketSystem:225-279` as the live wiring.

**Positive regression:** A rolled `price_spike` produces a higher close that a sale consumes.

**Negative regression:** A rolled spike never reaches a sale; test must fail after doc fix.

## Regression scenarios

Positive: a seeded run records an active `price_spike` row. Negative: `events` option absent means no event system is installed (`systems.ts:170`).

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
