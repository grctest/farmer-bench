# Findings and fixes — hunting lease / easement farmer

## F-01 — Enrollment pays into one named account per kind, not both (Low, documentation mismatch)

- Evidence: `LAND_ENTERPRISES.conservation_easement.accountId = 'gov_payments'` and `.hunting_lease.accountId = 'other_income'` (`engine/land-enterprises.ts:38,46`); `enrollLandEnterprise` posts `profile.accountId` credit / `cash` debit (`:189-205`). The prompt expects both accounts on each enrollment.
- Impact: an agent reconciling the ledger against the prompt's claim will misread the posting.
- Fix: correct the prompt/doc wording to "a named account per enterprise" and link `LAND_ENTERPRISES` as the authority. No engine change is needed unless a dual posting is actually desired.

## F-02 — Hunting lease does not remove acres from cropping (Low, false lens premise)

- Evidence: `LAND_ENTERPRISES.hunting_lease.restrictsCropping = false` (`engine/land-enterprises.ts:45`); `enrollLandEnterprise` sets `enrolledAcres`/`enterpriseUse` only when `restrictsCropping` is true (`:206-218`); `croppingAcresForLandEnterprise` reads `field.enrolledAcres` (`:24-29`) and agronomy skips only fully committed fields (`engine/agronomy.ts:760,770`). `lat.md/land-water.md:83-85` confirms the easement is the acre-removing enterprise.
- Impact: an agent that enrolls a hunting lease expecting crop development to stop will still plant the field.
- Fix: keep the engine behavior (it matches the design docs) and amend the prompt's acre-removal criterion to apply to conservation easements; add a status field `restrictsCropping` so the agent can see it before enrolling (it is already in `publishedLandEnterpriseBands` at `:62-70`).

## F-03 — Duty clawback is bounded by current cash (Low, silent cap)

- Evidence: `advanceLandEnterpriseNight` computes `clawbackCents = min(state.finance.cashCents, ...)` (`engine/land-enterprises.ts:440-448`), so an insolvent farm can breach a duty without a full recovery posting.
- Impact: the published 0.2 clawback is not fully realized when cash is short; the shortfall is not carried as a receivable.
- Fix: post the unrecovered clawback to `accounts_receivable` (or a named obligations seam) so the debt remains observable, or document the cash cap explicitly in `lat.md/land-water#Reconsidered land enterprises`.

## F-04 — No runtime ledger delta captured (Medium, evidence gap)

- Evidence: `bun src/farmbench/cli.ts run --seed 1` attempted five times; all aborted with injected `EIO` on CLI command modules before dispatch. A non-proxy lens is registered (`runner/lifecycle-drivers-environmental.ts:1609-1626`) but no ledger result was observed in this audit.
- Impact: cash/NAV and no-double-pay are source-verified but not runtime-probed here.
- Fix: rerun the fixed-seed probe on a fault-free host and record the actual `gov_payments`/`other_income` and `cash` deltas plus the rejected duplicate-enrollment response.

## Verified working (not findings)

- Two real enterprises with published rates, accounts, notices and duty days (`land-enterprises.ts:33-50`).
- Enrollment guards, named-account cash posting, persistence and notices (`:132-247`).
- Easement acre removal through `enterpriseUse`/`enrolledAcres` and agronomy skip (`:206-218`; `agronomy.ts:760,770`).
- 0.2 early-exit clawback, field clearing and Night duty-breach clawback with alerts (`:289-354,421-545`).
- Real counterfactual lens with `enroll_land_enterprise` and `nav` metric (`lifecycle-drivers-environmental.ts:1609-1626`).
