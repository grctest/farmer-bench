# Verification — FSA ARC/PLC

## Frame

Seed **7**, ruleset `standard`, default opening (base acres, no election), horizon 365 days / 1460 ticks. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings, and symbol citations |
| committed-artifact | `lat.md/information-programs.md`, README, CHANGELOG (context only) |
| runtime-probed | None |
| historical | Prompt's stale "fsaEligibility in registry / crpEnrollmentEffects has no caller" claims — used only for now-fixed list |

## Source symbols read

`engine/programs.ts`: `fsaEligibility`, `arcPaymentCents`, `plcPaymentCents`, `postFsaArcPlc`, `crpEnrollmentEffects`, `allocateExtendedPrograms`, `fsaDocumentClosureReady`, `acreageSpotCheck`, `fsaPlantedAcresForCrop`, `recordArcBenchmark`, `validateArcBenchmarkAgainstState`, constants 119-148/674. `engine/fsa.ts#fsaPaymentReadout`. `tools/registry/programs.ts#programsToolEntries` (`apply_grant`, `close_program_documents`), `tools/registry/observe.ts#get_programs`, `engine/finance/lending-night.ts#settlementSweepsNight:127`, `engine/finance/transfers-night.ts` (CRP boundary), `engine/scoring.ts`, `engine/state/invariants-*.ts`.

## Gap re-verification summary

| Prompt-claimed gap | Current source | Disposition |
|---|---|---|
| `fsaEligibility` doc/source disagreement | live in engine, called by registry/observe | **resolved** |
| `crpEnrollmentEffects` no caller | live at `leases.ts:1719` | **resolved** |
| Payment once-only | `fsa_paid:` guard live | verified |
| Eligibility/constants live | verified | verified |
| Readout uses recorded election day | uses current day | **open FA-01** |
| FSA docs discoverable | no default set | **open FA-02** |
| Signup window field consistent | stale comment | **open FA-03** |

No source, test, config, `lat.md`, prompt or reference artifact was modified.
