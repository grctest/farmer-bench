# Stage 3: Weight-class advice

## Claim under audit

Does `weightClassAdvice` return a genuine sell/wait signal per class?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `weightClassAdvice` | source-verified | `market-rhythm.ts:155-167` + `WEIGHT_CLASSES:35-38` — cattle 450/620/800kg, hog 90/120/145kg; `light→wait`, `target→sell`, `heavy→sell`. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Advice | `manage_markets action=weight` | species alias normalization (`registry/market-rhythm.ts:63-95`) | pure function of weight | none | no state write | cls/advice/targetKg | no cash | `market-rhythm.ts#weightClassAdvice` | source-verified |

## Verdict

**Partially functional (read path).** Genuine non-constant advice source-verified, but no sale consumes it (CB-01). No runtime probe.

## Findings raised by this stage

### CB-01 — High — Cash-bid and weight-class advice have no live sale consumer

`cashBidCents` and `weightClassAdvice` are defined only in `market-rhythm.ts:137-167` and are called only by `tools/registry/market-rhythm.ts:55-96` (`manage_markets action=bid/weight`), which returns read-only data with unchanged state. Repository search found no other caller, so no accepted bid ever becomes cash, a receivable or a standing change. The signal layer is advisory-only by construction.

**Fix:** Add an executable sale route that consumes a `signalRef` from `manage_markets action=bid` (or park a limit order at the quoted bid) and settle through `sellSpotLot`/`settleLimitOrdersNight`.

**Positive regression:** A `bid` signal followed by a sell action produces cash and a standing credit at the engine close.

**Negative regression:** A `bid` signal followed by any action leaves cash unchanged; test must fail after fix.

## Regression scenarios

Positive: a 400kg cattle returns `light/wait`; 820kg returns `heavy/sell`. Negative: all weights return the same advice; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
