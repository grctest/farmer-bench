# Stage 4: Price profile state

## Claim under audit

Does `createMarketState` carry base price and volatility from catalog provenance, or from hard-coded constants?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `createMarketState` | source-verified | `markets.ts:376-416` merges `DEFAULT_PRICE_PROFILES` with supplied base prices and provenance; `basePricesCents` snapshots initial `pricesCents`. |
| Default run wiring | source-verified | `scenario.ts#buildStartingState:437-450,557` derives base prices and provenance from the crop catalog. |
| Fallback provenance | source-verified | `MARKET_BASE_PRICE_FALLBACK_PROVENANCE.sourceId='code-literal:markets.ts#BASE_PRICES_CENTS'` (`markets.ts:358-366`). |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Provenance | no caller base-price argument in sale tools | registry fallback | catalog values passed at state construction | n/a | `priceProvenance` persists | `get_market_prices` returns provenance | no direct NAV effect | `scenario.ts#buildStartingState`, `markets.ts#createMarketState` | source-verified |

## Verdict

**Partially functional.** Catalog provenance is wired into default runs source-verified, but volatility/seasonality remain unregistered literals (S1-01/S1-02). No runtime probe.

## Findings raised by this stage

### S1-01 — Medium — Volatility, mean reversion and pulse constants are unregistered code literals

`COMMON_DAILY_VOLATILITY=0.006`, `CROP_DAILY_VOLATILITY=0.012`, `DAILY_MEAN_REVERSION=0.12`, `PRE_HARVEST_PREMIUM=0.04`, `HARVEST_DISCOUNT=0.1` are module-private literals in `markets.ts:368-372` and are absent from both the catalog and the provenance registers (repository search found no other reference). The calibrated seasonal path therefore has no catalog-backed source of truth, only a code-literal fallback.

**Fix:** Move the five constants into the markets catalog with `sourceRegister` entries and thread them through `createMarketState` profiles; add a calibration band for the realized close spread.

**Positive regression:** A catalog override of harvest discount changes the quoted close on day 225 with a provenance citation.

**Negative regression:** Changing the catalog value leaves the close unchanged; test must fail after fix.

### S1-02 — Low — Stale suspicion: base prices are hard-coded in the default run

The prompt suspects `BASE_PRICES_CENTS` drives the live path. Source shows `buildStartingState` derives `marketBasePrices` and `marketBasePriceProvenance` from `catalog.crops.crops` and passes them to `createMarketState` (`scenario.ts:437-450,557`); `BASE_PRICES_CENTS` is only the no-catalog fallback (`markets.ts:189-200,358-366`). Tool-fallback paths that call `createMarketState()` with no args still use code literals.

**Fix:** Keep the fallback but document `scenario.ts#buildStartingState` as the default-run authority; add a test asserting provenance sourceId is not `code-literal` in a catalog run.

**Positive regression:** Default run quote provenance names the crop catalog.

**Negative regression:** Default run is provenance `code-literal:markets.ts#BASE_PRICES_CENTS`; test must fail.

## Regression scenarios

Positive: default-run quote provenance cites the catalog. Negative: a no-catalog fallback reports `code-literal`, as designed.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
