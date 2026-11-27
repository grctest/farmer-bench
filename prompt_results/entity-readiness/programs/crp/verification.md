# Verification record — crp

## Commands and limits
- Direct reads used: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`, then `src/farmbench` source-first.
- Symbol verification: `grep -rnw <symbol> src/farmbench --include="*.ts"` plus direct reads of every cited file; absent symbols are recorded as findings, not dropped.
- NOT run (operator instruction): `bun test`, `bun run check` (full check chain), dispatcher probe, any live model provider. No runtime-probed claims are made.
- `lat search` / `lat locate` returned no sections in this environment; direct reads were used as the contract permits. `lat check` returned an undetailed "Check failed" — pre-existing graph state, because no `lat.md/` file was modified by this audit.
- Output path: operator-directed `entity-readiness/program/crp/`; the prompt §6 plural folder name is superseded by the explicit operator instruction.
- No source/test/catalog/config/`lat.md/` file was modified.

## Declared frame
Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: `standard` ruleset, catalog opening from `buildStartingState` (one 40-acre field, 10,000,000c cash, base acres corn 20/soybean 16/winter_wheat 4, four phases, 365-day horizon); no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

## Evidence classes used
- source-verified: current code paths, constants and call graphs (majority of claims).
- committed-artifact: catalog JSON values (certifications, markets, parcels, calibrated finance).
- runtime-probed: none.
- historical: CHANGELOG and prior-report statements, never used to establish current status.

## Absent symbols / dead callers (recorded as findings)
- No production caller for `crpEnrollmentEffects` or `allocateExtendedPrograms`; no `crp` rate helper from `CALIBRATED_PROGRAMS.crp` is used by the live path.

## Stale documentation claims

- `lat.md/information-programs.md` CRP routing claim and program prompt "no CRP payment at Night" are both false: `crpRentalNight` pays on day 200.

## Representative verified-live symbols
`TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `assertStateInvariants`, `buildObservation`, `fsaEligibility`, `arcPaymentCents`, `plcPaymentCents`, `postFsaArcPlc`, `fsaDocumentClosureReady`, `acreageSpotCheck`, `fsaPlantedAcresForCrop`, `programStackingConflict`, `fsaPaymentReadout`, `apply_grant`, `file_acreage_report`, `close_program_documents`, `get_programs`, `get_fsa_payment`, `enroll_crp`, `crpRentalNight`.

## Verified advisory-only / no live caller
`engine/programs.ts#crpEnrollmentEffects`, `#allocateExtendedPrograms`, `calibrated-finance.ts#fsaSignupOpen` (readout only), `CALIBRATED_PROGRAMS.crp` (published but unused by live CRP path).

No runtime success is claimed.
