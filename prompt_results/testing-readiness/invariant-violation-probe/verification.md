# Verification

## What was verified

- The invariant hub is a single entry point and is wired to the tick, dispatcher, facade and persistence (source-verified).
- `assertOrgHierarchy` enforces duplicate owner, unknown manager, non-foreman manager, over-span and cycles (source-verified).
- `assertCoverageInvariants` enforces acreage, progress, rectangle validity, ordering and the column cap; the RLE over-cap fallback is logged (source-verified).
- `postLedgerEntry` validates accounts, uniqueness, positive safe-integer amounts and balance (source-verified).
- `assertInsuranceState`, `assertLivestock`, `assertWasteState`, `assertSensingMarketingWaterState`, `assertAdvancedSystemsState` and `assertManureStorageMassConservation` exist and are called by the hub (source-verified, sampled).
- The dispatcher discards a rejected candidate state before committing the session (source-verified).

## What was not verified

- No runtime probe was run: no dispatcher probe authorized, no tests, no model provider, no lat CLI. All verdicts are static.
- I did not exhaustively read every one of the ~1,700 lines of the hub or every per-domain validator; families were sampled at the cited symbols.
- The overlap and cell-cap gaps (INV-01, INV-02) are proven by source arithmetic, not by executing the validator.

## Search queries

- `grep -n "assertStateInvariants|assertOrgHierarchy|assertCoverageInvariants|assertLedgerBalanced|assertDomainCapabilities|assertInsuranceState" src/farmbench --include *.ts`
- `grep -n "assertPowerAvailabilityParity|assertManureStorageMassConservation|assertFieldChemicalState|..." src/farmbench --include *.ts`
- `grep -n "MAX_SOW_HEAD|POLLINATION_BOOKING_FEE_SHARE|MAX_ROUND5_ENTRIES|MAX_ADVANCED_SYSTEM_ENTRIES" src/farmbench --include *.ts`
- `grep -n "WORK_ORDER_MASK_CELL_CAP" src/farmbench --include *.ts`

## Evidence summary

All findings are source-verified with file:line. Counts: Medium 2 (INV-01, INV-02), Low 3 (INV-03, INV-04, INV-05), Critical/High 0.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed".
