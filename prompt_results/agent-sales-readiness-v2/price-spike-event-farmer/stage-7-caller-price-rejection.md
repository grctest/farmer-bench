# Stage 7 — Caller-price rejection

## Claim under audit

Is a caller-supplied spike price rejected in favour of the engine quote?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-system.ts:250-276` | source-verified | multiplier derived from event magnitude and ceiling, not caller input |
| `markets-tool-sell-spot.ts:194,365-368` | source-verified | caller price ignored; sale uses engine quote |
| `markets.ts#spotQuoteForLot` | source-verified | caller price capped at 2× authoritative quote |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | caller spike price | tools | ignored; quote from bumped engine close | n/a | state unchanged by label | `ignoredArgs` | settlement at engine quote | `market-system.ts:250-276`, `markets-tool-sell-spot.ts:194` | source-verified |

No caller-supplied spike price enters the close or a sale. No finding.

## Verdict

**Fully functional (source)**. Runtime not re-probed.

## Regression scenarios

Positive: two sales differing only by a forged spike price settle identically. Negative: a forged price changes cash; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
