# Stage 4 — Evidence authority (`eco-water-quality`)

**Bottom line: PARTIAL (EW-03).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `verify_ecosystem_credits` (`advanced-systems.ts:1667-1687`) accepts `recordId`, `fieldId`, `loggedActions`, `practice`; no `practiceVerified` flag. |
| Reachable | PASS | Requires a persisted record and a catalog program (`:1690-1706`). |
| Executed | PASS | Calls `verifyEcosystemCreditsFromState` (`:1713-1721`) → `ecosystemEvidenceValid(..., state)` (`ecosystem-markets.ts:349-355`) and `ecosystemFieldPracticeEligible` (`:356-370`). |
| Effective | PARTIAL | Evidence must resolve to a real field with machine-filed operations-log actions (`:174-200`), but for `nutrient_management` the required action is a generic `plant` (`:203-208`); the catalog's `soil_test` measurement has no reader (EW-03). |
| Observable | PASS | `accepted`, `reasons`, and the resulting record returned; `REJECTED` code on failure (`advanced-systems.ts:1735-1743`). |
| Settled | PASS | Verification stamps `creditsIssued`, `creditUnit`, `settlementQuoteCents` (`ecosystem-markets.ts:315-328`). |
| Repeatable | PASS by source | One verification per crop year (`:306-308`). |

**Now-fixed.** Hand-built `practiceVerified`/`loggedActions` flags cannot self-attest verification; the enforceable part of the evidence path is live. **Residual EW-03** narrows the claim to "soil-test evidence", which is catalog metadata only in current source. Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **evidence authority**, the current source is partially functional: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The open item on this stage is EW-01 (No acre-year stacking gate for ecosystem credits) EW-02 (No one-enrollment-per-field/season dedupe) EW-03 (`soil_test` measurement is not backed by a soil-test record) EW-04 (Season term keeps catalog 3-year permanence). No runtime provider or full test suite was run.
