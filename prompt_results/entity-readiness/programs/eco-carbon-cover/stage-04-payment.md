# Stage 4 — Payment (`eco-carbon-cover`)

**Bottom line: PASS with EC-02.**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `settle_ecosystem_credits` (`advanced-systems.ts:1749-1760`) has no price/quantity argument; auto-settlement runs at contract end via `expireEcosystemRecordsForState` (`ecosystem-markets.ts:477-564`, called `compliance.ts:250`). |
| Reachable | PASS | Requires `status === 'verified'` and absence of the `credits settled` note (`:1766-1771`; `:493-499`). |
| Executed | PASS | Generates a balanced `cash` debit / `other_income` credit ledger entry (`:1790-1806`; `:507-519`) and stamps the note (`:1807`, `:533`). |
| Effective | PASS | `paymentCents = ecosystemCreditPaymentCents(program, record.creditsIssued)` (`:1783-1786`) at the catalog price 1,800¢/tCO2e; no caller price. `creditsIssued` is engine-derived from acres × years × 0.35 rate less measurement uncertainty (`ecosystem-markets.ts:111-131,315-320`). |
| Observable | PASS | Success returns `paymentCents` and the settled record; failure codes `NOT_VERIFIED`, `ALREADY_SETTLED`, `NOTHING_TO_SETTLE` (`:1766-1789`). |
| Settled | PASS | Once-only via the `credits settled` note; both the manual and Night paths check the same note, so a Night pass after a manual settle cannot pay twice. |
| Repeatable | NOT PROBED | One verification per year; settlement once per record. |

**Residual EC-02 (source-verified).** No acre-year stacking check prevents the same field from also carrying water-quality/biodiversity records, so the "once per acre-year" economic claim is wider than what the code enforces. Fix and regressions in `findings-and-fixes.md`.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **payment**, the current source is partially functional: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The open item on this stage is EC-01 (No one-enrollment-per-field/season dedupe) EC-02 (No cross-program acre-year stacking gate) EC-03 (Short-term term keeps catalog 10-year permanence). No runtime provider or full test suite was run.
