# Stage 8: Settlement and evidence

## Claim under audit

Does a fixed-seed 365-day year show bid-driven value landing in cash/receivables/NAV?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Settlement chain | source-verified | bids/weight advice are read-only; actual cash flows come from `sell_spot`, `sell_direct`, `settleLimitOrdersNight` and their ledger/standing effects. |
| Committed artifact | committed-artifact | `CHANGELOG.md:5` records solver remediation; dated evidence only. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Evidence | sale tools + Night executor | registry gated | ledger/standing | markets Night | persist | notices | cash + NAV + standing | `market-system.ts#settleLimitOrdersNight`, `scoreFarmRun` | source-verified |

## Verdict

**Technical support: partially functional** — sale settlement is live, but the bid/advice signal layer is cosmetic (CB-01). **Economics: not verifiable** — no fixed-seed 365-day probe was run.

## Findings raised by this stage

### CB-01 — High — Cash-bid and weight-class advice have no live sale consumer

`cashBidCents` and `weightClassAdvice` are defined only in `market-rhythm.ts:137-167` and are called only by `tools/registry/market-rhythm.ts:55-96` (`manage_markets action=bid/weight`), which returns read-only data with unchanged state. Repository search found no other caller, so no accepted bid ever becomes cash, a receivable or a standing change. The signal layer is advisory-only by construction.

**Fix:** Add an executable sale route that consumes a `signalRef` from `manage_markets action=bid` (or park a limit order at the quoted bid) and settle through `sellSpotLot`/`settleLimitOrdersNight`.

**Positive regression:** A `bid` signal followed by a sell action produces cash and a standing credit at the engine close.

**Negative regression:** A `bid` signal followed by any action leaves cash unchanged; test must fail after fix.

## Regression scenarios

Positive: a bid-informed sale realizes cash at the engine quote. Negative: the signal layer alone changes no cash today.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
