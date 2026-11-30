# Stage 4 — Nightly life and deadlines — collateral and lien

Verdict: **Functional**. Covenant check day, cure deadlines and pending-pledge settlement run in Night with non-destructive breach paths. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Covenant check day 306 | source-verified | `lender.ts` | present |
| Pending pledge settlement | source-verified | Night finance passes | present |
| Missed deadline produces notice | source-verified | breach markers/notices | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status`, Night composer |
| Exact schema | read-only status |
| Registration / availability | finance domain |
| Handler | covenant results from state |
| Engine mutation | breach/cure markers |
| Scheduler/Night caller | `lending-night.ts` |
| Persisted state / invariants | application prefixes |
| Observation / alert | `COVENANT_*` notices enabling `get_lender_status` |
| Ledger / NAV settlement | enforcement only |
| Exact source symbols | `COVENANT_CHECK_DAY`, `openCovenantBreaches` |
| Evidence class | source-verified |

## Findings raised here
None.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LIEN-02 whatIf `rateBps`; LIEN-04 alias tool names lack fallback keys; LIEN-03 sale-outlet note informational. Post-remediation context: LIEN-01 — canonical `pledge_collateral`/`release_lien`/`get_lender_status` schemas admit their handler aliases. Current authoritative symbols: `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
