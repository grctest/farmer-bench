# Government direct credit — entity readiness audit

Prompt: `prompts/plan-prompt/finance-11-government-direct-credit.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the denial gate, verified projection artifact, farm-plan evidence, calibrated caps, unique disbursement and lag are enforced by the request path; the guaranteed fallback is advisory and the separate `creditProductAvailable` screen is not the decision authority. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-product-identity.md](stage-1-product-identity.md) · [stage-2-denial-gate.md](stage-2-denial-gate.md) · [stage-3-plan-and-cash-flow-evidence.md](stage-3-plan-and-cash-flow-evidence.md) · [stage-4-disbursement.md](stage-4-disbursement.md) · [stage-5-recovery.md](stage-5-recovery.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/credit.ts#creditDecision` · `#creditProductAvailable` · `#CREDIT_PRODUCT_CAPS_CENTS` · `#COMMERCIAL_DENIAL_PREFIX` · `#UNVERIFIED_DENIAL_CLAIM_PREFIX` · `#hasPendingCreditDisbursement` · `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS` · `src/farmbench/tools/registry/finance-credit.ts#request_credit` · `#record_credit_denial` · `#file_lender_package` · `src/farmbench/engine/finance.ts#settleDueCreditDisbursements`.
