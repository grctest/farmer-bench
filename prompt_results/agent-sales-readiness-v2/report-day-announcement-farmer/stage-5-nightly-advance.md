# Stage 5 — Nightly advance

## Claim under audit

Does `advanceMarketRhythmNight` have a live caller during the 365-day loop, or is rhythm state optional and off by default?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-rhythm.ts#advanceMarketRhythmNight:83-134` | source-verified | applies due reports once, writes `pricesCents`, `appliedReports`, `MARKET_REPORT` notices |
| Live caller | source-verified | market rhythm Night pass wired into the standard system set; dispatcher seeds rhythm (`:378-385`) |
| `market-rhythm.ts:103-121` | source-verified | `basePricesCents` left unchanged (RPT-02) |
| `markets.ts#stepMarketPrices:496` | source-verified | uses `basePricesCents ?? pricesCents` as prior → step decays next evening |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Executed | `manage_markets action=enable` (or dispatcher default) | tool + runner | `extendedSystems.marketRhythm` present | `advanceMarketRhythmNight` on Night | `appliedReports`, `pricesCents` | report notice | adjusted close reaches sales | `market-rhythm.ts:83-134` | source-verified |

The Nightly advance is live; the open question is default-on behavior (RPT-01) and the one-close decay target (RPT-02).

## Verdict

**Partially functional (source)** — live advance, step target/decay undocumented. Runtime not re-probed.

## Regression scenarios

Positive: a day-90 report applies exactly one step and the next evening reverts toward baseline. Negative: a report is applied twice in one year; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
