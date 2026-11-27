# Stage 2: Bid generation

## Claim under audit

Does `cashBidCents` emit a seeded noisy bid tied to a real market close?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `cashBidCents` | source-verified | `market-rhythm.ts:137-152` — `current = state.market.pricesCents[marketCrop(crop)]`, draw on `markets.report` stream, ±2% band, floor 1 cent; returns `null` if no close. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Bid | `manage_markets action=bid` | read-only | derived from persisted close | none | no state write | bidCents in result | no cash | `market-rhythm.ts#cashBidCents` | source-verified |

## Verdict

**Fully functional (read path).** Bid is seeded and tied to the real close source-verified; it never settles (CB-01). No runtime probe.

## Findings raised by this stage

### CB-01 — High — Cash-bid and weight-class advice have no live sale consumer

`cashBidCents` and `weightClassAdvice` are defined only in `market-rhythm.ts:137-167` and are called only by `tools/registry/market-rhythm.ts:55-96` (`manage_markets action=bid/weight`), which returns read-only data with unchanged state. Repository search found no other caller, so no accepted bid ever becomes cash, a receivable or a standing change. The signal layer is advisory-only by construction.

**Fix:** Add an executable sale route that consumes a `signalRef` from `manage_markets action=bid` (or park a limit order at the quoted bid) and settle through `sellSpotLot`/`settleLimitOrdersNight`.

**Positive regression:** A `bid` signal followed by a sell action produces cash and a standing credit at the engine close.

**Negative regression:** A `bid` signal followed by any action leaves cash unchanged; test must fail after fix.

### CB-03 — Low — Bid seed falls back to the literal `'farmbench'` outside dispatcher context

`tools/registry/market-rhythm.ts:37-38` uses `context.seed ?? 'farmbench'`; a caller invoking the tool without a seeded context gets a different bid stream from the run seed. The dispatcher does pass a seed, so normal runs are safe.

**Fix:** Make the seed mandatory in `manage_markets` context or read it from `state.runConfig`/clock instead of a fallback literal.

**Positive regression:** Two calls with the same run seed produce the same bid regardless of tool-context plumbing.

**Negative regression:** Omitting context changes the bid sequence; test must fail after fix.

## Regression scenarios

Positive: same seed/close yields the same bid. Negative: no market close returns `null`.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
