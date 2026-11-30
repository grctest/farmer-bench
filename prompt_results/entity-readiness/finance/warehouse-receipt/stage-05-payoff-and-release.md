# Stage 5 — Payoff and release — warehouse receipt

Verdict: **Functional**. A posted payoff artifact gates release; release is idempotent, and a forged release argument cannot pass because the guard reads persisted markers. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Payoff prefix gates release | source-verified | `lender.ts#LIEN_PAYOFF_PREFIX:433`, `#hasLienPayoff` | present |
| Release requires pledge and payoff | source-verified | `recordLienRelease:612-628` | present |
| Idempotent second release | source-verified | `hasLienRelease` early return | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `pay_off_lien`, `release_lien` |
| Exact schema | canonical keys present |
| Registration / availability | finance domain, M/A/E |
| Handler | validates pledge, payoff, then appends release marker |
| Engine mutation | payoff/release markers in applications |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | prefix markers |
| Observation / alert | `LIEN_RELEASED` notice, `payoffReadyIds`/`releasedLienIds` |
| Ledger / NAV settlement | payoff posts once |
| Exact source symbols | `pay_off_lien`, `release_lien`, `recordLienRelease` |
| Evidence class | source-verified |

## Findings raised here
None.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. WR-03 (guard omits enablingTool / crop-key fallback) and WR-04 (no receipt observation view) remain Low/Medium. Post-remediation context: WR-01 — `lender.ts#eligibleCollateralFromState` derives receipted grain from live receipts. Current authoritative symbols: `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, `src/farmbench/engine/lender.ts#pledgedSaleAllowed`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
