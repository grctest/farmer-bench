# Verification - CRP

## Fixed evidence setup
Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No runtime probe was executed; runtime behaviour is **not re-probed**.

## Verified (source-verified)
- `enroll_crp` registration, eligibility (program_eligible + tenure), timely-report prerequisite, duplicate/conflict guards (`tools/registry/leases.ts:1958-2097`).
- `crpRentalNight` live settlement, calibrated band rate, annual cap, `crp_paid:<year>` guard, breach fine/unenrolment, ledger posting (`finance/transfers-night.ts:289-457`; `finance-system.ts:189`).
- CRP is not paid through `postFsaArcPlc` (`engine/programs.ts:1487-1498`).
- `crpEnrollmentEffects` has a production caller (`leases.ts:2089`) but its effects are advisory.
- Contract length 10-15 years is published but not persisted (`calibrated-finance.ts:362-363`; `observe.ts:1391-1394`).
- No signup-window gate in `enroll_crp`; `SIGNUP_WINDOW_CLOSED` unreachable (`programs.ts:720-728`).
- Owned-parcel planting block absent (`agronomy.ts:1253-1271`).
- `programsState` not covered by `assertStateInvariants` (`state/invariants.ts:117-203`).

## Not verified
- Actual dispatcher outcome / payment amount for a fixed seed (no probe).
- Second-season continuity (source only).
- Whether a 365-day run reaches terminal state without harness faults.

## Commands / queries used
- `grep -n "postFsaArcPlc|crpRentalNight|crp" src/farmbench/engine/finance/lending-night.ts src/farmbench/engine/finance/transfers-night.ts`
- `grep -rn "crpEnrollmentEffects" src/`
- `grep -rn "CRP_COVER|conservationRestriction|startsWith('crp:')" src/farmbench/tools/registry src/farmbench/engine`
- `grep -n "baseAcres|programsState" src/farmbench/engine/state/invariants*.ts`
- direct reads of the cited files.

## Evidence-class summary
- source-verified: all matrix rows.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Result summary
Overall: **Partially functional**. Findings: 0 Critical, 1 High, 3 Medium, 3 Low.

## Enhancement pass

Re-verified without a runtime probe. Re-checked in current source: (a) `enroll_crp` eligibility/tenure/acreage/duplicate/stacking and the absence of a signup gate (`leases.ts:1967-2097`); (b) the lease-only `CRP_COVER` restriction and the agronomy conservation-field set (`leases.ts:2064-2082`; `agronomy.ts:1253-1271`); (c) the Night rental, cap, breach fine/payable and year marker (`transfers-night.ts:299-457`); (d) the calibrated band/cap/term/payment day (`calibrated-finance.ts:289-424`); (e) the CRP readout and alert (`observe.ts:1376-1408`; `observe-alerts.ts:909-911`); (f) `crpEnrollmentEffects`/`crpEnrollmentGateCode` (`programs.ts:698-761`) and the `apply_grant` redirect (`tools/registry/programs.ts:274-298`); (g) `programsState` coverage in `assertStateInvariants` (`invariants.ts:117-203`; `types.ts:433`).

Could not re-verify: dispatcher outcomes, the actual seeded rental, second-season continuity and terminal-state safety (no probe authorized). Fixed setup remains seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

Grep/read queries used this pass: `crpEnrollmentGateCode(`, `fsaSignupOpen|programSignupOpen|signupOpen`, `programsState`, `crpCatalogParcelEligible`, `gradedLotSaleGate`, plus direct reads of `tools/registry/leases.ts`, `engine/programs.ts`, `engine/finance/transfers-night.ts`, `engine/calibrated-finance.ts`, `tools/registry/observe.ts`, `engine/observe-alerts.ts`, `engine/agronomy.ts`, `engine/state/invariants.ts`, `engine/state/types.ts`, `tools/registry/programs.ts`.

Evidence-class summary for this pass: source-verified for every disposition; committed-artifact, runtime-probed and historical: none.
