# Findings and fixes — ecosystem credit integrity

Verdict **READY-WITH-GAPS**: enrollment, verification, payment, expiry and NAV are live; permanence is not enforced by the simulation and the profit evidence is a proxy.

## F1 [Medium] Permanence clawback has no Night caller

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`; callers are
  `cancelEcosystemEnrollmentRecord` and `ecosystemPendingClawbackCents` only.
- **Why:** a breach is only clawed back if an agent cancels; a silent breach keeps verified NAV and paid cash.
- **Fix:** add a Night permanence audit that cancels breaching records and posts the clawback with a typed once key.
- **Evidence:** source-verified.

## F2 [Medium] Settlement once-guard is a note marker

- **Where:** record settlement in `ecosystem-markets.ts` (stamps a note once-guard rather than a ledger once key).
- **Why:** a dropped marker could re-pay or a text edit could defeat dedup; the prompt notes this.
- **Fix:** use `postOnceKeyedLedgerEntry` with a typed `ecosystem-settlement:<program>:<field>:<year>` key.
- **Evidence:** committed-artifact (prompt note) + source-verified marker shape.

## F3 [Medium] Enrollment authority mislabeled in the lens

- **Where:** prompt cites `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`; the credit enrollment tool is `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts:1995`).
- **Why:** an agent can enroll a conservation easement believing it enrolled a credit program; the two have different payments and restrictions.
- **Fix:** document both and add an eligibility preview to the ecosystem read.
- **Evidence:** source-verified.

## F4 [Medium] Verification is agent-invoked only

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts:2170` → `verifyEcosystemCreditsFromState`.
- **Why:** an enrolled record can sit unverified forever with no Night sweep or skipped-draw record.
- **Fix:** run a Night verification pass for due records with a recorded skip reason.
- **Evidence:** source-verified.

## F5 [Medium] No paired stewardship lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `ecosystem_verified`/`ecosystem_paper` with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F6 [Low] NAV bucket ignores pending clawback and unpaid fees

- **Where:** `src/farmbench/engine/scoring.ts` ecosystemCredits pricing via `ecosystemNavCents`.
- **Fix:** net expected clawback liability and require the registry fee posting before verification.
- **Evidence:** source-verified.

## Verified working

- **source-verified** enrollment is a real bounded state change (dedup and stacking guarded).
- **source-verified** accrual is rate × acres with an uncertainty haircut; payment is credits × program price.
- **source-verified** verification requires state-resolved evidence (field + filed operations, soil test or imagery).
- **source-verified** expiry runs in the compliance Night sweep.
- **source-verified** verified unsettled credits enter the NAV bucket with a basis label and haircut.
