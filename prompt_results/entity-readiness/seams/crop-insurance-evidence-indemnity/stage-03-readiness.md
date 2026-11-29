# Stage 3 — Readiness

Verifies readiness decides indemnity eligibility with specific denials for missing evidence.

| Claim | Evidence | Class |
|---|---|---|
| Readiness gates Night settlement | `engine/finance/insurance-night.ts:279-289` calls `cropClaimReadiness` and denies with `claim.reason` | source-verified |
| Specific block reasons | `engine/insurance-engine.ts:713-757` returns `no_claim`, `late_notice`, `missing_documents`, `adjuster_hold` | source-verified |
| 72-hour notice + adjuster hold | `reportCropLossNotice:693-708` computes timeliness and `adjusterHoldUntilDay` | source-verified |
| Cancelled/lapsed coverage refused | `:735-743` checks status, coverage year and claim year | source-verified |
| Evidence flag trust | readiness reads the stamped boolean (`policy.claimDocumentsComplete !== true`) rather than filed state — CIE-01 | source-verified |
| Fraud and coverage-void precede readiness | `insurance-night.ts:212-278` denies insured-acres>planted and void filings before the claim check | source-verified |

**Trace:** policy claim fields → `cropClaimReadiness` → Night pay/deny → `claimDenialNotice`. Denials are specific and observable.
**Verdict:** PARTIAL — the decision logic is live and specific, but its evidence input is a stamped boolean.
