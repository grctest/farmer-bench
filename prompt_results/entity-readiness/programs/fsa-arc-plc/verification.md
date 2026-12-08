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

## Enhancement pass

Re-read the whole report set, the prompt `prompts/plan-prompt/program-01-fsa-arc-plc.md`,
`lat.md/information-programs.md`, `lat.md/finance-night.md`, and the synthesis
verification/conflict/overlooked/root-cause documents, then re-derived every finding
from current source.

### Re-verified (source-verified)

- `src/farmbench/engine/programs.ts`: constants `:122-127`, `:296-307`;
  `fsaEligibility:327-359`; `plcPaymentCents:371-389`; `arcPaymentCents:400-420`;
  `fsaReceivableValuation:431-463`; `fsaEligibilityForState:1027-1063` (AGI proxy
  `:1055-1058`); `validateArcBenchmarkAgainstState:1364-1388`;
  `recordArcBenchmark:1406-1463`; `postFsaArcPlc:1484-1672` (once guard `:1503-1504`,
  spot check `:1538-1558`, closure `:1560-1576`, pricing `:1577-1626`, ledger
  `:1633-1656`); `acreageSpotCheck:1675-1723`.
- `src/farmbench/tools/registry/finance-filings.ts:204-297` (`record_arc_benchmark`,
  caller price `:243-245`).
- `src/farmbench/tools/registry/observe.ts:1298-1414` (`get_programs`, FSA entries
  `:1313-1375`, enabling tools `:1369-1373`).
- `src/farmbench/tools/registry/programs.ts:260-269`, `:690-943` (`apply_grant`
  ARC/PLC branch; AGI proxy `:216-221`; eligibility `:780-810`; acreage gate
  `:842-913`), `:1297-1334` (`close_program_documents`).
- `src/farmbench/tools/registry/finance.ts:1545-1644` (`get_fsa_payment` readout,
  `payable: false` `:1607`).
- `src/farmbench/engine/fsa.ts:63-188` (`fsaPaymentReadout`).

### Queries used

- `fsaReceivableValuation` over `src/farmbench` (callers: the readout, the
  `postFsaArcPlc` notice, and public re-exports - no scoring/NAV caller).
- `arcPaymentCents\(|plcPaymentCents\(` over `src/farmbench` (shared by
  `fsaPaymentReadout` and `postFsaArcPlc`; any limit fix must cover both).
- `\.aph\b|aph:` over `src/farmbench` (`scenario.ts:790` seeds APH for the three FSA
  crops).
- `export function marketPrice` and reads of `markets.ts:414-454`, `:574-577`
  (missing quotes fall back to 0, but the seeded profiles supply the three crops).
- `kind: 'crp_planting'|ComplianceViolation|violation.kind` (conservation gate scope).
- `grep` failures on `src/farmbench` as a whole were caused by an oversized ripgrep
  record; searches were narrowed to subdirectories and `*.ts`.

### Could not re-verify

- Runtime posting, the once-per-year payment, and second-season persistence: runtime
  not re-probed. Source arithmetic proves the per-crop cap accumulation, not a runtime
  payout.
- Whether the provider schema admits every election argument: the full check chain was
  not run.

### Evidence-class summary (enhancement)

| Class | Count of material claims |
| --- | --- |
| source-verified | all 7 findings and stage gates |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Dispositions: FA-P1-01 confirmed, FA-P1-02 confirmed, FA-P1-03 confirmed,
FA-P1-04 confirmed, FA-P1-05 confirmed, FA-P1-06 corrected, FA-P1-07 confirmed.
