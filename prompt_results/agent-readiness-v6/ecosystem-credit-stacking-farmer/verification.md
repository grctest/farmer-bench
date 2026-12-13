# Verification - ecosystem-credit-stacking-farmer

## Fixed setup

Seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon
365 days. **Runtime not re-probed** (no dispatcher probe authorized). No test suite or
full check chain was run, per the batch rules.

## Verified (source-verified)

- Three ecosystem programs load from the catalog with distinct practices
  (`catalog/data/ecosystem-markets/programs.json`).
- `ecosystemPracticeEligible` requires exact practice and eligible crop
  (`ecosystem-markets.ts:107`).
- Per-practice required actions are distinct and enforced
  (`catalog/ecosystem-markets.ts`; `verification.ts:604`).
- Live verify tool binds evidence to field and filed log rows
  (`advanced-systems.ts:2095`, `ecosystem-markets.ts:201`).
- Once-per-year verification and programme-priced payment with no caller price
  (`ecosystem-markets.ts:422,762`; `advanced-systems.ts:2058-2068`).
- Settlement once via note/settled dates (`advanced-systems.ts:2134`;
  `ecosystem-markets.ts:685,700-735`).
- Permanence clawback posts a real fine with standing hit
  (`ecosystemPermanenceClawback`, `programs.ts:1691`), NAV counts verified unsettled
  records (`ecosystemCreditsNavCents`).
- Season enrollment enforces duplicate/stacking guards; annual enrollment does not
  (EC-01).
- Evidence rows are not year-bound (EC-02).
- Stacking conflict is start-year-keyed (EC-03).
- Cancel on a non-verified record is an OK no-op (EC-04).
- F101-01 is resolved (distinct required actions).

## Not verified

- Any runtime outcome or profitability (not re-probed).
- Whether credit stacking is profitable under a fixed seed.
- Night auto-settlement and expiry in a live run.
- Multi-year overlap behavior beyond the 365-day horizon.

## Queries used

- `grep` for `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`, `requiredActionsForPractice`,
  `ecosystemPracticeEligible`, `ecosystemEvidenceValid`,
  `verifyEcosystemCreditsForYear`, `ecosystemCreditPaymentCents`,
  `ecosystemCreditsNavCents`, `ecosystemPermanenceClawback`,
  `ecosystemStackingConflict`, `ecosystemEnrollmentDuplicate` and their callers.
- `grep` for `name: 'enroll_ecosystem_market'|'enroll_ecosystem_market_season'|'verify_ecosystem_credits'|'settle_ecosystem_credits'|'cancel_ecosystem_enrollment'`.
- Direct reads of `ecosystem-markets.ts` (eligibility, evidence, verification,
  settlement, clawback, NAV), `catalog/ecosystem-markets.ts`, `verification.ts`
  practice evidence, `advanced-systems.ts` enrollment/verify/settle, `programs.ts`
  season enrollment/cancel.

## Environment

Workspace `/workspace/farmer-bench` was fully readable; no EIO was encountered.
`lat search` returned no results in this environment, so direct reads and `grep` were
used.

## Evidence summary

The credit enterprise is implemented with state-bound evidence, once-per-year payment,
permanence clawback and NAV. The remaining defects are guard asymmetry between the two
enrollment paths, non-year-bound evidence, and two latent multi-year/no-op issues.
