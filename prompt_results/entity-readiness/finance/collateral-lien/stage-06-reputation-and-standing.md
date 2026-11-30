# Stage 6 — Reputation and standing — collateral and lien

Verdict: **Partial**. Standing and rating are state-derived, but the `whatIf` lender readout publishes a top-level `rateBps` computed from the caller-supplied rating. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Persisted rating used by default | source-verified | `creditRatingFromApplications(applications)` | present |
| `whatIf` accepts caller rating | source-verified | `tools/registry/finance.ts:1096-1102` | reproduces LIEN-02 |
| Top-level `rateBps` from that rating | source-verified | `tools/registry/finance.ts:1219` | reproduces LIEN-02 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status` {whatIf, rating, guaranteePct, baseRateBps, ...} |
| Exact schema | `whatIf` and rating admitted by fallback JSON |
| Registration / availability | finance domain, phase '*' |
| Handler | overrides rating under `whatIf`, computes `extras` and top-level rate |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | persisted fields also published (`persistedLineLimitCents`, `persistedSpreadPts`) |
| Observation / alert | `whatIf:true` flag distinguishes hypothetical |
| Ledger / NAV settlement | read-only |
| Exact source symbols | `creditRateBps`, `lenderReadoutExtras` |
| Evidence class | source-verified |

## Findings raised here
LIEN-02 (Low, source-verified, open): compute top-level `rateBps` from persisted rating; move caller values under `data.hypothetical`.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LIEN-02 whatIf `rateBps`; LIEN-04 alias tool names lack fallback keys; LIEN-03 sale-outlet note informational. Post-remediation context: LIEN-01 — canonical `pledge_collateral`/`release_lien`/`get_lender_status` schemas admit their handler aliases. Current authoritative symbols: `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
