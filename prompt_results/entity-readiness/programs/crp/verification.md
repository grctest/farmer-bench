# Verification - CRP

## Fixed evidence setup
Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No runtime probe was executed; runtime behaviour is **not re-probed**.

## Verified (source-verified)
- `enroll_crp` registration, eligibility (program_eligible + tenure), timely-report prerequisite, duplicate/conflict guards (`tools/registry/leases.ts:1958-2097`).
- `crpRentalNight` live settlement, calibrated band rate, annual cap, `crp_paid:<year>` guard, breach fine/unenrolment, ledger posting (`finance/transfers-night.ts:289-457`; `finance-system.ts:189`).
- CRP is not paid through `postFsaArcPlc` (`engine/programs.ts:1487-1498`).
- `crpEnrollmentEffects` has a production caller (`leases.ts:2089`) but its effects are advisory.
- Contract length 10-15 years is published but not persisted (`calibrated-finance.ts:363-364`; `observe.ts:1391-1394`).
- No signup-window gate in `enroll_crp`; `SIGNUP_WINDOW_CLOSED` unreachable (`programs.ts:698-728`).
- Owned-parcel planting block absent (`agronomy.ts:1254-1268`).
- `programsState` not covered by `assertStateInvariants` (`state/invariants.ts:117-205`).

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
