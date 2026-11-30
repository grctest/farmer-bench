# Stage 10 — Failure modes and recovery — flower budget

Verdict: **Partial**. Caller-price, double-sale and lien-blocked paths are specific and non-destructive; wrong-crop bushel revenue, waived packing cost, cull-as-grade-a and demand-exceeded guards are untestable because those seams are not wired. Evidence: source-verified.

## Evidence matrix

| Guard | Evidence class | Source symbol | Status |
|---|---|---|---|
| Caller price rejected | source-verified | `attemptedSpotPriceArgs` | present |
| Double sale / lien block | source-verified | lot status + `lienSaleGuard` | present |
| Cull sold as grade-a | source-verified | grade gates in market channels | present |
| Waived packing cost / demand exceeded | source-verified | no live seam | gap (FBE-02/FBE-06) |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | florist sale tools |
| Exact schema | no caller price |
| Registration / availability | markets channels |
| Handler | grade/lien validation then post |
| Engine mutation | no post on rejection |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | lot grade/status |
| Observation / alert | rejection codes |
| Ledger / NAV settlement | no post on rejection |
| Exact source symbols | `market-channels.ts`, `lienSaleGuard`, `settledLotPriceCents` |
| Evidence class | source-verified |

## Findings raised here
FBE-02/FBE-06 recur as untestable guards.
