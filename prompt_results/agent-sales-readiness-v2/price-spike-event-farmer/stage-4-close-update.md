# Stage 4: Close update

## Claim under audit

Does `stepMarketPrices` apply the event bump to a new persistent evening close?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Stepped close | source-verified | `markets.ts:460-534` writes `pricesCents=next`, `basePricesCents=next`, `lastClose` on evening phases. |
| Bump | source-verified | `market-system.ts:262-279` overwrites `pricesCents` from `basePrices` × `spikeMultiplier` and persists it in state. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Close | no direct price arg | evening only | event overlay on stepped close | markets Night | persisted until next step | `PRICE_SPIKE_CLOSE` notice | later sales read bumped close | `market-system.ts#createMarketSystem`, `markets.ts#stepMarketPrices` | source-verified |

## Verdict

**Fully functional (source).** Close is written and persisted source-verified. No runtime probe.

## Findings raised by this stage

### PS-03 — Low — Spike bump overrides the daily close during the event window

`market-system.ts:262-276` rebuilds `pricesCents` from `basePrices` (which `stepMarketPrices` had just set to the stepped close at `markets.ts:531`) times `spikeMultiplier`, so the seeded mean-reverting deviation is replaced for the duration of the spike. The design intends an overlay on the unshocked close, so this is documented behavior but not surfaced to the agent.

**Fix:** Disclose in the `PRICE_SPIKE_CLOSE` notice that the close is event-overlaid and that the baseline returns after expiry.

**Positive regression:** A spike notice states the baseline close and the overlay multiplier.

**Negative regression:** An agent cannot distinguish the spike close from the baseline close; test must fail after fix.

## Regression scenarios

Positive: spike day close > baseline close. Negative: bump is recomputed away before any sale can observe it.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
