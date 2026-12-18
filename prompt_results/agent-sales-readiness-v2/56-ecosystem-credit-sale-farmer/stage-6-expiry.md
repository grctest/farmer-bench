# Stage 6 - Expiry

- Status: **broken for the 365-day lens**. Expiry is implemented and wired but cannot fire in a standard attempt; it only works in multi-year runs.
- Evidence: source-verified; pure-function probe.

## What works

- `ecosystemRecordExpired` (lines 791-803) and `expireEcosystemRecords` (lines 806-826) move `enrolled`/`pending`/`verified` records to `expired` at contract end.
- `expireEcosystemRecordsForState` (lines 834-928) settles a newly expired, verified, unsettled record from the verification quote through the shared once key, emits `ECOSYSTEM_CREDITS_SETTLED`, and emits `ECOSYSTEM_RECORD_EXPIRED` for the rest. It returns unchanged state when nothing newly expires (lines 841-844).
- Its live caller is real: `sweepComplianceFilings` (compliance.ts line 321) inside `settlementSweepsNight` (lending-night.ts lines 106-124) inside the finance Night composer (finance-system.ts line 183).
- `advanceFinancialLifecycles` has an independent expiry branch (financial-lifecycle.ts lines 246-326).

## What is broken or missing

1. **Expiry never fires in a 365-day attempt.** `endsYearIndex = startedYearIndex + contractYears >= 1`, and the clock stays in year 0 for the whole attempt (probe: `expired@day365y0 false`). Both call sites are therefore no-ops every Night of a standard season; the `ECOSYSTEM_RECORD_EXPIRED`/`ECOSYSTEM_CREDITS_SETTLED` notices never appear, and a record enrolled on day 1 remains `enrolled` or `verified` through day 365.
2. **Expired verified records are paid in full despite a permanence breach** (financial-lifecycle.ts lines 252-296), inconsistent with the cancel path (stage 5).
3. **A CRP conflict at expiry strands the record silently.** `expireEcosystemRecordsForState` skips settlement on a conflict (lines 860-867) but the record is still marked expired afterwards, so it can never settle, and the notice carries no enabling tool or explanation.
4. **Terminal records are never pruned.** `expireEcosystemRecords` maps status only; `rejected`/`expired`/`cancelled` rows persist for the run (bounded by `MAX_ADVANCED_SYSTEM_ENTRIES`, `lat.md/invariants.md` line 47; invariant at `invariants-advanced-systems.ts#assertEcosystemRecord`, lines 1038-1094).
5. **Rejected records never expire** at all (`ecosystemRecordExpired` only handles the expiry branch for the statuses in `expireEcosystemRecords`), so a rejected record and its paid fee stay on the books forever.

## Fix

- Fix the calendar (see stage 4) or run a horizon-closing settlement pass so expiry has one live Night in a 365-day attempt.
- Apply the permanence clawback before paying an early-expired record.
- On a CRP conflict at expiry, keep the record settleable and publish an `enablingTool`/reason instead of expiring it unpaid.
- Prune terminal records after their clawback window, and expire rejected records after a retention period.
