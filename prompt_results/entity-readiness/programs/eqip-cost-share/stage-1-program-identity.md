# Stage 1: Program identity

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `apply_grant` handles `eqip` and `apply_eqip_preapproval` is a separate programs tool | `src/farmbench/tools/registry/programs.ts:504`, `:1406` |
| Reachable | Phase `M/A/E`; field and practice required | `programs.ts:848-897` |
| Executed | Definition built from `CALIBRATED_PROGRAMS.eqip` | `programs.ts:143-152` |
| Effective | 50% cost share, per-acre cap from the calibrated midpoint | `programs.ts:143-152`; `calibrated-finance.ts:368-373` |
| Observable | `costSharePct`, `rateCentsPerAcre`, `paymentBasis` returned | `programs.ts:1107-1139` |
| Settled | Receivable now; cash at the scheduled grant day | `programs.ts:1044-1074` |
| Repeatable | Definition is a constant | same |

## Trace and notes

- The definition's `costSharePct` is 50 and `rateCentsPerAcre` is `eqipCoverCropRateCentsPerAcre()` (band midpoint).
- A caller-supplied `eligibleCostCents` is ignored for EQIP (`ignoredEconomics`, `programs.ts:800-805`) and the payment is derived from state (stage 5).
- Pool is `CALIBRATED_PROGRAMS.eqip.aggregateCapCents` unless persisted (`programs.ts:996-997`).

Findings: none.
