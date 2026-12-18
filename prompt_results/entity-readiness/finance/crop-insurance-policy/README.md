# Crop insurance policy — entity readiness audit

Prompt: `prompts/plan-prompt/finance-03-crop-insurance-policy.md`.
Re-derived from **current source only** (`src/farmbench/**`, files dated 2026-12-15 → 2026-12-17). No dispatcher/provider probe was run; runtime behavior was **not re-probed**. Prior report in this folder treated as a historical lead only.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — open/enroll, catalog-derived premium & deadlines, premium billing, year-end indemnity, prevented-planting, appeal and balanced ledger postings are all live; settlement acre basis, standing consequences, the insurance-maintained sale gate and schema reachability are incomplete. |
| Economic viability | **Not verifiable** — no authorized fixed-seed 365-day probe (prompt caveat CI-03); source arithmetic alone cannot establish entity profitability. |

Persona record (for a future authorized probe): seed `1`, default/`standard` ruleset, standard opening scenario, 365-day horizon (1,460 ticks). No fixed-seed dispatcher probe was performed.

## Documents

[Stage 1 — Identity and terms](stage-1-identity-and-terms.md) ·
[Stage 2 — Opening and eligibility](stage-2-opening-and-eligibility.md) ·
[Stage 3 — Pricing and settlement math](stage-3-pricing-and-settlement-math.md) ·
[Stage 4 — Nightly life and deadlines](stage-4-nightly-life-and-deadlines.md) ·
[Stage 5 — Cross-instrument gates](stage-5-cross-instrument-gates.md) ·
[Stage 6 — Reputation and standing](stage-6-reputation-and-standing.md) ·
[Stage 7 — Observation and alerts](stage-7-observation-and-alerts.md) ·
[Stage 8 — Failure modes and recovery](stage-8-failure-modes-and-recovery.md) ·
[Stage 9 — Profit, invariants and repeatability](stage-9-profit-invariants-repeatability.md) ·
[Findings and fixes](findings-and-fixes.md) ·
[Verification](verification.md)

## Key source anchors

- `src/farmbench/engine/insurance-engine.ts` — `InsurancePolicy`, `createInsurancePolicy`, `indemnityCents`, `indemnityCentsFromPolicy`, `preventedPlantingCents`, `preventedPlantingCentsForCrop`, `policyDeadlineDay`, `cropPolicyActiveFor`, `cropClaimReadiness`, `reportCropLossNotice`, `coverageVoidForFilings`, `settleDuePreventedPlanting`, `insuranceAppealDecision`, `INSURANCE_ADJUSTER_SERVICE`, `INSURANCE_APPEAL_POLICY`.
- `src/farmbench/engine/finance/insurance-night.ts` — `insuranceBillingNight`, `insuranceSettlementNight`, `claimDenialNotice`, `disasterRecoveryRoomCents`.
- `src/farmbench/engine/calibrated-finance.ts` — `RMA_CROP_PROFILES`, `RMA_DEADLINES`, `rmaPreventedPlantingFactor`, `rmaClaimTimeliness`, `rmaInsurancePremiumCents` (via engine).
- `src/farmbench/tools/registry/insurance.ts` — `insuranceToolEntries` (`enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, non-crop tools).
- `src/farmbench/tools/registry/observe.ts` — `get_insurance_status`; `src/farmbench/engine/observe-alerts.ts#namedDeadlines`.
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/state/invariants-insurance.ts#assertInsuranceState`.

## Resolved since prior audit

- **CI-01 (deadlines 74/196/227)** — resolved: `createInsurancePolicy` defaults to `RMA_DEADLINES` (`src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES` = 74/196/227, Dec-10 = 344), and `policyDeadlineDay` reads each persisted policy's own fields; the retired 15/137/200 fallback is not a read path. Re-verified, not re-reported.
- **CI-02 (fraud fine cash shortfall)** — resolved: `insuranceSettlementNight` fraud branch splits the fine into `cash` and `accounts_payable` and posts a balanced entry; no skipped liability. Re-verified, not re-reported.
- Prior-report findings **CI-A, CI-B, CI-C** were re-derived from today's source; all three remain present and are carried forward with current citations in `findings-and-fixes.md` (alongside newly derived CI-D…CI-H).

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | CI-C, CI-E |
| Medium | 1 | CI-D |
| Low | 5 | CI-A, CI-B, CI-F, CI-G, CI-H |

Top findings: **CI-E** — `insurance_maintained` covenant has no sale/payment-outlet gate despite the documented wrong-crop exclusion; **CI-C** — insurance adjuster is standing-neutral so no reputation consequence or remembered default exists for this instrument; **CI-D** — `enroll_insurance` cancel/renew calls are rejected without an irrelevant `crop` argument because `crop` is unconditionally required in the schema/dispatch validator.
