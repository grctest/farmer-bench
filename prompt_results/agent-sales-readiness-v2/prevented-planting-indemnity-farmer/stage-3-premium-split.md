# Stage 3 — Premium split — prevented-planting indemnity farmer

**Verdict: Fully functional. Evidence: source-verified.**

The unsubsidised producer share must be split from published rates and charged once in Night settlement.

## Evidence matrix

| Gate | Symbol | Current source | Evidence |
|---|---|---|---|
| Engine helper | `engine/insurance-engine.ts#insuranceSubsidyCents` | Lines 302–313: validates whole cents and `[0,1]` share, returns `round(gross * (1 - subsidyPct))` | source-verified |
| Live caller (premium) | `engine/finance/insurance-night.ts:72` | Calls `insuranceSubsidyCents(...)` in the Night insurance pass | source-verified |
| Live caller (obligations) | `engine/finance/obligations-night.ts:154` | Calls `insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)` | source-verified |
| Gross premium | `engine/insurance-engine.ts#rmaInsurancePremiumCents` | Catalog rate × insured acres, non-negative finite guard (`:206–216`) | source-verified |
| Enrollment subsidy | `tools/registry/insurance.ts:220` | `subsidyPct: 0.48` from published authority; caller `subsidyPct` ignored | source-verified |

## Trace

- **Exposed / reachable:** premium and subsidy are set at enrollment from catalog values, not caller arguments.
- **Executed:** both Night composers call the single engine helper; no duplicate local formula found.
- **Effective:** the producer-paid share is derived from the persisted policy terms; the federal share is the complement.
- **Observable:** `get_insurance_status` reports `totalPremiumCents`; the split rows themselves are not projected (minor transparency gap already covered by INS-02's proposed `subsidySource`).
- **Settled / durable:** nightly passes post against `state.finance` through the ledger; no fractional cents.
- **Repeatable:** the helper is pure and idempotent across Night ticks.

## What works
Single authoritative formula with two live Night callers; caller `premiumRate`/`subsidyPct` values are ignored and echoed; safe integer arithmetic.

## What is broken or missing
No independent finding. The only residual is disclosure of the subsidy source row in status, folded into INS-02.

## How to fix
No fix required for functionality. Optional: include `subsidySource: 'rma_published'` in the INS-02 `coverageBasis` projection.
