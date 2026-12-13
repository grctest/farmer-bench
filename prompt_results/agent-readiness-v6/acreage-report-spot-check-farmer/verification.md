# Verification

## Method

- Source-first audit of `/workspace/farmer-bench/src/farmbench` on
  2026-12-13, grounded in the non-test `lat.md/` sections named by the prompt,
  `README.md` and `CHANGELOG.md`.
- Claims are labelled **source-verified**, **committed-artifact**,
  **runtime-probed** or **historical**. This audit used source-verified only.
- Prior notes were leads: A-01 and A-03 were re-derived at current symbols.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon. No run
was made.

## What was checked

- Exposure/availability for `get_fsa_payment`, `file_acreage_report`,
  `apply_grant`, `close_program_documents`, `get_field_status`,
  `get_observation`, `get_upcoming_obligations`.
- `acreageReportKey`/`parseAcreageReportKey`/`filedAcreageFor`/
  `acreageReportDayFor`, `fsaPlantedAcresForCrop`, `acreageSpotCheck`,
  `fsaEligibility`/`fsaEligibilityForState`, `postFsaArcPlc`,
  `fsaReceivableValuation`, `programDocumentClosure` family,
  `normalizeProgramId`/`programStackingConflict`/`programStackingAllowed`,
  `fsaElectionDayFor`, `fsaSignupOpen`, `fsaNetPaymentCents`.
- Every caller of `fsaReceivableValuation` and the stacking filter in the live
  `apply_grant` handler.

## What was not done

- No dispatcher probe, app run, live model provider, full test suite or check
  chain (`RULES.md`), so no runtime success is claimed.
- No season was run, so profitability is not established.

## Environment

Workspace readable throughout; no EIO encountered on this target.
