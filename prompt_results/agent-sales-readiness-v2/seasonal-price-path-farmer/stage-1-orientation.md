# Stage 1: Orientation

## Claim under audit

Does a price-observation tool expose the seeded path and current evening close before any sale?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Tool registry plumbing | source-verified | `TOOL_REGISTRY` asserts name uniqueness at module load (`tools/registry.ts:578-644`); `providerVisibleTools()` filters placeholders (`:736-738`); `exportToolSchemas()` emits closed schemas (`:802-834`); `availableToolsForState()` filters phase/availability/domain (`:714-733`). |
| `get_market_prices` | source-verified | `tools/registry/observe.ts:831-836`, domain `observe`, phase `*`, returns the live `MarketState` (pricesCents, priceProfiles, priceProvenance, lastClose). |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Orientation | `get_market_prices` (phase `*`) | provider-visible single entry | read-only `state.market` return | none | read-only | current close + peak-day profiles | none | `tools/registry/observe.ts#get_market_prices`, `markets.ts#createMarketState` | source-verified |

## Verdict

**Partially functional.** Current close and peak-day profiles are exposed source-verified; the deterministic forward path is not pre-quoted (S1-03). No runtime probe.

## Findings raised by this stage

### S1-03 — Low — Price observation exposes only the current close, not the deterministic forward path

`get_market_prices` returns `state.market ?? createMarketState()` (`tools/registry/observe.ts:831-836`), so the agent sees `pricesCents`, `priceProfiles` (peak days) and `lastClose` but not the seeded future closes. The path is replayable, not pre-quoted; pulse timing must be inferred from peak days.

**Fix:** Add a read-only `get_market_path` tool that steps `stepMarketPrices` over the remaining horizon on a cloned state without mutating live state, and label it provisional.

**Positive regression:** An agent can read projected closes for days 150/225 before selling.

**Negative regression:** No forward path is available and the agent must guess peak days; test must fail after fix.

## Regression scenarios

Positive: read prices before selling and see `lastClose`/`priceProfiles`. Negative: assert a future path is returned; today it is not.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
