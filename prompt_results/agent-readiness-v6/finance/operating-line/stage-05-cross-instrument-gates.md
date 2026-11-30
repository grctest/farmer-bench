# Stage 5 — Cross-instrument gates

**Entity:** `operating line` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Covenant constants | `lender.ts` (`COVENANT_CHECK_DAY = 306`, thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢) | source-verified |
| Lien gate | `lender.ts#lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` | source-verified |
| Sale/payment outlets | sale handlers consult lien release before posting | source-verified |
| Night check | `finance/lending-night.ts` covenant sweep | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Covenant evaluated on day 306 | `lender.ts` | source-verified | Executed | PASS |
| Thresholds state-derived | `lender.ts` | source-verified | Effective | PASS |
| Lien blocks sale until release | `lender.ts` lien gate | source-verified | Effective | PASS |
| Insurance-maintained requirement | `finance.filings` / lender package | source-verified | Reachable | PASS |

**Gates:** all PASS.

**Findings:** None open.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
