# Findings and fixes — hunting lease / easement farmer

Severity-ranked; each finding is **source-verified**, **runtime-probed**, or **committed-artifact**.

## F-01 — Enrollment pays into one named account per kind, not both (Low, documentation mismatch) — source-verified

`engine/land-enterprises.ts#LAND_ENTERPRISES` sets `conservation_easement.accountId = 'gov_payments'` (`:38`) and `hunting_lease.accountId = 'other_income'` (`:46`); `enrollLandEnterprise` posts `profile.accountId` credit / `cash` debit (`:189-205`). The prompt expects both accounts on each enrollment. An agent reconciling against that claim will misread the posting.
**Fix:** correct the prompt/doc wording to "a named account per enterprise" and link `LAND_ENTERPRISES` as the authority. No engine change unless a dual posting is desired.

## F-02 — Hunting lease does not remove acres from cropping (Low, false lens premise) — source-verified

`LAND_ENTERPRISES.hunting_lease.restrictsCropping = false` (`engine/land-enterprises.ts:45`); enrollment sets `enrolledAcres`/`enterpriseUse` only when `restrictsCropping` is true (`:206-218`); `croppingAcresForLandEnterprise` (`:24-29`) reads `field.enrolledAcres` and agronomy skips only fully committed fields. `lat.md/land-water#Reconsidered land enterprises` confirms the easement is the acre-removing enterprise. An agent enrolling a hunting lease expecting crop development to stop will still plant the field.
**Fix:** keep engine behaviour and amend the prompt's acre-removal criterion to apply to conservation easements; `restrictsCropping` is already published in `publishedLandEnterpriseBands` (`:53-70`) for agent visibility.

## F-03 — Duty clawback bounded by current cash (Low, silent cap) — source-verified

`advanceLandEnterpriseNight` computes `clawbackCents = Math.min(next.finance.cashCents, ...)` (`engine/land-enterprises.ts:440-448`), so an insolvent farm can breach a duty without a full recovery posting and the shortfall is not carried as a receivable.
**Fix:** post the unrecovered clawback to `accounts_receivable` (or a named obligations seam), or document the cash cap explicitly in `lat.md/land-water#Reconsidered land enterprises`.

## F-04 — No runtime ledger delta captured (Medium, evidence gap) — committed-artifact / runtime-probed

`bun src/farmbench/cli.ts run --seed 1` could not run (Bun absent; Node aborts on `bun:` imports). A real non-proxy lens is registered at `runner/lifecycle-drivers-environmental.ts:1609-1626` (`v6-land-enterprise-enrollment-farmer`, `enroll_land_enterprise`, `nav`), but `docs/reference/scripted-year-baseline.json`'s 120-lens baseline has no land-enterprise entry. Cash/NAV and no-double-pay are source-verified but not runtime-probed here.
**Fix:** rerun the fixed-seed probe on a fault-free host and publish the lens in the committed baseline; record the `gov_payments`/`other_income` and `cash` deltas plus the rejected duplicate-enrollment response.

## Now fixed since the original audit (verified, not findings)

- Two real enterprises with published rates, accounts, notices and duty days (`engine/land-enterprises.ts#LAND_ENTERPRISES`, `:33-50`: easement 6,500c/acre due day 120; hunting lease 2,500c/acre due day 90).
- Enrollment guards, named-account cash posting and notices (`:132-247`); termination with 0.2 early-exit clawback and field clearing (`:289-354`).
- Easement acre removal through `enterpriseUse`/`enrolledAcres` and agronomy skip (`:206-218`).
- Night duty-breach clawback with alerts (`:422-545`) and `landEnterpriseAlerts` (`:513`).
- Actions exposed with complete schemas: `tools/registry/land-enterprises.ts#landEnterpriseToolEntries` (`:19`, `enroll_land_enterprise` at `:23`).

## Verified working (not findings)

- `croppingAcresForLandEnterprise` (`:24-29`) is a pure, shared authority for croppable acres.
- `publishedLandEnterpriseBands` (`:53-70`) discloses `restrictsCropping`, clawback share and duty day before enrollment.
- The registered lens is non-proxy (`lensSpec` at `:1609-1626`), unlike the seven flower proxy lanes.
