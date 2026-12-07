# Crop insurance policy — Stages 7–9: observation, failure modes, invariants & repeatability

Overall for this group: **Partially functional**. Status tools and specific denials exist; a blocked claim consumes the year and only an appeal can recover it.

## Evidence matrix

| Stage | Public tool / schema | Registration & availability | Handler | Engine mutation | Night caller | Persisted state & invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 7 Observation/alerts | `get_insurance_status`, `report_crop_loss`, `appeal_insurance_denial`, `claim_prevented_planting` | `observe.ts:1189`; adjuster expects these tools (`insurance-engine.ts:77-83`) | read/notice closures | none / denial notices | `claimDenialNotice` in Night (`insurance-night.ts:28-52`) | denial notice carries `claimId`, `deniedCents`, `lossDay` | reports policies, totals, active status, claim counts | n/a | `insurance-engine.ts:553-...,799-...`, `insurance-night.ts:28-52` | source-verified |
| 8 Failure/recovery | same | phase `M/A/E` | `cropClaimReadiness`, `insuranceAppealDecision` | settlement sets `settledYear` even when `!claim.ready` (`insurance-night.ts:316-339`); appeal window 60 days with outcomes `not_denied|late|insufficient_evidence|accepted` (`insurance-engine.ts:553-...`) | day 365 | `claimYearIndex`, `claimNoticeMet`, `claimDocumentsComplete`, `adjusterHoldUntilDay` | specific `INSURANCE_CLAIM_BLOCKED` / `INSURANCE_COVERAGE_VOID` / `INSURANCE_FRAUD` notices | fraud fine: cash portion + accounts_payable remainder (`insurance-night.ts:195-234`) | `insurance-night.ts:131-376`, `insurance-engine.ts:553-...` | source-verified |
| 9 Profit/invariants/repeatability | `get_insolvency_status` | phase `*` | read-only | none | n/a | `settledYear` prevents double pay; `preventedPlantingPaidKey` prevents duplicate PP pay (`insurance-engine.ts:416-550`) | n/a | indemnity posts once to `other_income` | `insurance-engine.ts:425-550`, `insurance-night.ts:340-366` | source-verified |

## Trace
- **Observation:** `get_insurance_status` is the status authority; the adjuster descriptor names the expected claim tools and evidence list.
- **Failure modes:** zero planted acres (fraud notice, no indemnity), insured > 105% of planted (fraud fine + denial), cancelled policy, coverage void for missing filings, claim readiness (notice window, documents, adjuster hold). The fraud fine is fully booked (cash + payable) in current source, so the prompt's CI-02 ("fine skipped when cash is short") is **not reproduced**.
- **Invariants:** `settledYear` and dedupe funds keys make payment once; the year-end posting is a balanced cash/other_income entry.
- **Repeatability/economics:** **not verified.** No seeded year was run, and the premium-versus-indemnity economics for seed 42 are unevidenced.
