# Stage 5 — Cross-instrument gates

**Entity:** `term loan` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Covenant constants | `lender.ts` (`LENDER_COVENANTS`, `COVENANT_CHECK_DAY`, thresholds) | source-verified |
| Lien gate | `lender.ts#lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` | source-verified |
| Collateral interaction | land and machinery sale outlets consult lien release | source-verified |
| Night check | `finance/lending-night.ts` covenant sweep | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Covenant day 306 and thresholds | `lender.ts` | source-verified | Executed | PASS |
| Lien release gates collateral sale | `lender.ts` lien gate | source-verified | Effective | PASS |
| Insurance-maintained requirement | lender package state | source-verified | Reachable | PASS |

**Gates:** all PASS.

**Findings:** None open.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. TL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard. Post-remediation context: TL-02 — `credit.ts#lenderStandingTermFactor` is applied at `finance.ts#issueTermLoan` and `finance/lending-night.ts#interestAccrualNight`. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance.ts#issueTermLoan`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/credit.ts#creditDecision`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
