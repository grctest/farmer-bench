# Government direct credit — entity readiness audit

Prompt: `prompts/plan-prompt/finance-11-government-direct-credit.md`.
Re-audited from current source at snapshot `4c62961e3` (prior report used `04d291f4c`).

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the `government_direct` request path is state-gated (commercial denial, calibrated screen presence, verified cash-flow projection, filed farm plan), schedules one uniquely-idled disbursement with the published lag, and settles it once in the Night lending tail. But the documented 14-day guaranteed fallback is advisory-only, a sibling government-direct product bypasses the denial gate, the calibrated guarantee cap is truncated, and two underwriting screens can disagree. |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe; runtime behavior was not re-probed. |

## Persona record

| Field | Value |
|---|---|
| Seed | `1` (fixed; `settings#resolveSeed` fallback) |
| Ruleset | default / standard |
| Opening scenario | `standard` (`opening-scenarios.ts#CANONICAL_OPENING_ID`, empty seed) |
| Horizon | 365 days, one crop year, four phases/day (1,460 ticks) |
| Instrument | `request_credit product=government_direct` (FSA direct operating), with `government_guaranteed` as the published fallback |
| Probe | none — no operator authorization; runtime not re-probed |

The agent applies, supplies a farm plan and a verified cash-flow projection, waits the published lag, receives one disbursement and repays once. The instrument is financial state, not a lending strategy. Home life and post-death succession are out of scope.

## Documents

[stage-1-product-identity.md](stage-1-product-identity.md) · [stage-2-denial-gate.md](stage-2-denial-gate.md) · [stage-3-plan-and-cash-flow-evidence.md](stage-3-plan-and-cash-flow-evidence.md) · [stage-4-disbursement.md](stage-4-disbursement.md) · [stage-5-recovery.md](stage-5-recovery.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Findings by severity

1 **High** (GOV-24-01) · 3 **Medium** (GOV-24-02, GOV-24-04, GOV-24-07) · 4 **Low** (GOV-24-03, GOV-24-05, GOV-24-06, GOV-24-08). See [findings-and-fixes.md](findings-and-fixes.md).

## Key source anchors

`src/farmbench/engine/credit.ts#creditDecision` · `#creditProductAvailable` · `#CREDIT_PRODUCT_CAPS_CENTS` · `#COMMERCIAL_DENIAL_PREFIX` · `#UNVERIFIED_DENIAL_CLAIM_PREFIX` · `#hasPendingCreditDisbursement` · `#REQUIRES_COMMERCIAL_DENIAL` · `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS` · `#commercialDenialReason` · `src/farmbench/tools/registry/finance-credit.ts#request_credit` · `#record_credit_denial` · `#file_lender_package` · `src/farmbench/tools/registry/finance.ts#get_credit_status` · `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` · `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` · `src/farmbench/engine/scoring.ts#computeNav`.
