# Crop insurance policy — entity readiness audit

Prompt: `prompts/plan-prompt/finance-03-crop-insurance-policy.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — enrollment, catalog premium/subsidy, deadline calendar, premium billing, year-end indemnity, prevented planting, fraud and appeal paths are live; the indemnity acre basis and reputation consequences are weak. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) · [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) · [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) · [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) · [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) · [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) · [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) · [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` · `#indemnityCents` · `#indemnityCentsFromPolicy` · `#preventedPlantingCents` · `#policyDeadlineDay` · `#settleDuePreventedPlanting` · `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` · `#insuranceSettlementNight` · `src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES` · `src/farmbench/tools/registry/insurance.ts` (`enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`).
