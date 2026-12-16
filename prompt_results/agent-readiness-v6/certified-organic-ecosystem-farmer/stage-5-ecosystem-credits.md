# Stage 5 - Ecosystem credits

Goal: enroll (annual and season paths), verify, settle, cancel, with registry fees, state-backed evidence, measurement uncertainty, permanence clawback, expiry and NAV carry; exactly one registration per public name and no shadowing.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `enroll_ecosystem_market` (advanced-systems, order ~high), `enroll_ecosystem_market_season` (programs), verify/settle/cancel entries | source-verified (two names, distinct groups) |
| Reachable | pass | needs catalog program, field, practice and cash for the registry fee | committed-artifact |
| Executed | pass | verification resolves evidence to a real field and filed operations; one verification per crop-program-field year | committed-artifact |
| Effective | **partial** | the annual `enroll_ecosystem_market` handler filters eligibility reasons to only `no_field`/`unknown_field` (so other ineligibility reasons pass), does no duplicate-record-id or duplicate-enrollment check, and defaults its id from `records.length + 1` (reusable after cancellation); the season handler checks duplicate ids and `ecosystemEnrollmentDuplicate` | source-verified (`src/farmbench/tools/registry/advanced-systems.ts:1995-2065` vs `src/farmbench/tools/registry/programs.ts:1512-1575`) |
| Observable / recoverable | pass | rejection reasons, pending clawback projection, alerts | committed-artifact |
| Settled / durable | pass | settlement is once-keyed; NAV counts only verified records net of registry fee; permanence breach claws back twice the paid amount | committed-artifact |

## Trace

- Tools: `enroll_ecosystem_market`, `enroll_ecosystem_market_season`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`.
- Owner symbols: `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible`, `#ecosystemEnrollmentDuplicate`, `#ecosystemStackingConflict`, `#verifyEcosystemCreditsForYear`, `#ecosystemCreditPaymentCents`, `#ecosystemPermanenceClawback`, `#ecosystemCreditsNavCents`, `#requiredActionsForPractice`.
- Ledger/NAV: registry fee, credit payment, clawback, NAV carry.

## Findings

- **ECO-01 (Medium)** the annual enrollment path skips the eligibility, duplicate and id guards the season path enforces. See `findings-and-fixes.md`.
- **ECO-02 (Medium)** unknown practices fall back to `['plant']` (or a keyword), so practice evidence is weakly bound. See `findings-and-fixes.md`.
