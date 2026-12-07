# Verification - FSA ARC/PLC

## Fixed evidence setup
Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No runtime probe was executed (not authorized); runtime behaviour is marked **not re-probed**.

## Verified (source-verified)
- Constants: AGI 90,000,000c, payment limit 12,500,000c, base-acre factor 85%, ARC guarantee 86%, ARC max 10%, enrolment basis day 30, acreage day 137, payment day 215, spot tolerance 5% (`engine/programs.ts:123-127`, `297-305`, `899`).
- `fsaEligibility` and `fsaEligibilityForState` gates (`programs.ts:327-359`, `1027-1063`).
- `arcPaymentCents`, `plcPaymentCents` integer-cent math (`programs.ts:371-420`).
- `postFsaArcPlc` Night call and once-per-year guard (`lending-night.ts:142`; `programs.ts:1484-1672`).
- Spot-check and document-closure withholds (`programs.ts:1538-1576`).
- `apply_grant` ARC/PLC handler and non-destructive rejection paths (`registry/programs.ts:700-941`).
- `get_programs` readout (`registry/observe.ts:1301-1413`).
- `crpEnrollmentEffects` production caller (`registry/leases.ts:2089`); `allocateExtendedPrograms` advisory-only.
- `programsState` absent from `assertStateInvariants` (`state/invariants.ts:117-205`).

## Not verified
- Actual dispatcher/settlement outcome for a fixed seed (no probe).
- Second-season end-to-end behaviour (source only).
- Whether a 365-day run reaches terminal state without harness faults.

## Commands / queries used
- `grep -n "FSA_AGI_CEILING_CENTS|...|postFsaArcPlc" src/farmbench/engine/programs.ts`
- `grep -n "postFsaArcPlc|crp" src/farmbench/engine/finance/lending-night.ts`
- `grep -rn "crpEnrollmentEffects|allocateExtendedPrograms" src/`
- `grep -rn "baseAcres" src/farmbench --include=*.ts`
- direct reads of the files cited above.

## Evidence-class summary
- source-verified: all matrix rows.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Result summary
Overall: **Partially functional**. Technical support is largely present; economic behaviour is caller-influenceable and bounded. Findings: 0 Critical, 2 High, 2 Medium, 3 Low.
