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

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **readiness**, the current source is fully functional at the source-wiring level: `engine/insurance-engine.ts#indemnityCentsFromPolicy`, `engine/finance/insurance-night.ts`, `engine/events.ts#activeHazardCount/#compoundLossFactor`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The entity-level caveat (CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
