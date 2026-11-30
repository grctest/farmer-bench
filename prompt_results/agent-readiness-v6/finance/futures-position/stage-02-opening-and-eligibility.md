# Stage 2 — Opening and eligibility — futures position

Verdict: **Functional**. Opening checks cash/margin and records unique positions and dates; rejected opens post nothing. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Initial margin 8% from state mark | source-verified | `quotes.ts` readout, `markets.ts` constant | present |
| Unique id and dates | source-verified | futures opening handler | present |
| Insufficient cash posts nothing | source-verified | handler cash check | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `open_futures` |
| Exact schema | crop, side, quantityBu, price args rejected where authority is caller-owned |
| Registration / availability | markets domain |
| Handler | resolves market price from state |
| Engine mutation | appends position with entry mark |
| Scheduler/Night caller | Night marking |
| Persisted state / invariants | positions |
| Observation / alert | positions readout |
| Ledger / NAV settlement | initial margin posted once |
| Exact source symbols | `open_futures`, `FUTURES_INITIAL_MARGIN_RATE` |
| Evidence class | source-verified |

## Findings raised here
None.
