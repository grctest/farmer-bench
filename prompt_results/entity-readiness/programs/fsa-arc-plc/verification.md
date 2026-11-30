# Verification — FSA ARC/PLC (re-run against current source)

## Frame
Seed 7 (`standard`, default opening, 365-day horizon) is documentation only. No dispatcher probe, `bun test`, check chain or live provider was run; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Files read directly
`src/farmbench/engine/programs.ts` (full: eligibility, deadlines, arcPaymentCents, spot check, postFsaArcPlc), `engine/fsa.ts` (readout, field:42-43,109), `engine/finance/lending-night.ts:127`, `tools/registry/programs.ts` (apply_grant, file_acreage_report, close_program_documents:1019-1131, definitions:54-143, fsaElectionDay:198), `tools/registry/observe.ts#get_programs:1270-1341`, `tools/registry/leases.ts:1739`, plus `lat.md/information-programs.md`, `lat.md/compliance-trade.md` and root README/CHANGELOG.

## Caller searches
- `fsaEligibility` → `tools/registry/programs.ts:663`, `observe.ts:1292`, `engine/programs.ts` (live; prompt doc claim resolved).
- `crpEnrollmentEffects` → `tools/registry/leases.ts:1739` (live; prompt "no caller" claim false).
- `postFsaArcPlc` → `engine/finance/lending-night.ts:127` (live Night caller).
- `close_program_documents` definition lookup → `DISASTER_PROGRAMS`/`COST_SHARE_DEFINITIONS` only; no `arc_plc` entry (FA-02).

## Source-derived arithmetic
AGI ceiling 90,000,000¢; payment limit 12,500,000¢; base-acre factor 85%; ARC guarantee 86%; ARC max payment 10%; spot tolerance 5%; deadlines day 30/137/215. Payment computed in integer cents from persisted base acres; no caller amount argument exists.

## Not verified without runtime authorization
Dispatcher validation/normalization, fixed-seed 365-day net benefit, once-only settlement across a real tick/year boundary and second-season persistence. No claim above is `runtime-probed`.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/programs.ts#fsaElectionDayFor/#postFsaArcPlc`, `engine/fsa.ts`, `engine/tax.ts#applyTaxElection/#recordedTaxElectionAssetClass`, `engine/finance/lending-night.ts:130`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 3 resolved finding group(s), 2 still open (EQ-01/EQ-02, EB-01/EW-01).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
