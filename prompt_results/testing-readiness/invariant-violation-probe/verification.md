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

## Enhancement pass

Re-verified every finding against the current tree with read-only file access (no test, harness, provider or lat CLI was run; no dispatcher probe authorized).

- **Re-verified:** `INV-01`/`INV-02` at `engine/scheduler/work-orders.ts:875,878-882,1396-1427`; `INV-03` at `engine/active-domains.ts:50-118` and `tools/tool-codes.ts:942-955`; `INV-04` at `engine/ledger.ts:147,255,377-407,552-571` and `engine/state/invariants.ts:1130`; `INV-05` at `runner/dispatcher.ts:676-722,988-994,1455-1534` and `providers/session.ts:1134-1136`; hub composition at `engine/state/invariants.ts:117-203`; facade validation cadence at `engine/facade.ts:218-220,278-280,333-339`; tick gate at `engine/tick.ts:116-118`; org hierarchy at `engine/delegation.ts:145-213`.
- **Could not be re-verified:** runtime behaviour of any gate (no probe authorized); the full 1,739-line hub and every domain validator (sampled at the cited symbols); `postLedgerEntry`'s behaviour beyond the read ranges.
- **Queries used:** `grep` for `assertDomainCapabilities`, `assertCoverageInvariants|WORK_ORDER_MASK_CELL_CAP`, `assertLedgerBalanced|validateEntries`, `rejectedToolEnvelope|harness:`, `pushHarnessError|harnessErrors`, `HARNESS_ERROR`; targeted `read` of the ranges above.
- **Evidence-class summary:** all enhancement dispositions are source-verified (file:line). No committed-artifact or runtime-probed evidence was added. Counts: confirmed 4, corrected 1, invalidated 0, new 1.
