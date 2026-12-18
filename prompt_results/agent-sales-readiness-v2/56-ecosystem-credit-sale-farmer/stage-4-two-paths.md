# Stage 4 - Two paths (manual sale vs automatic settlement)

- Status: **broken in a 365-day attempt**. The two paths share a once key so they cannot double-pay, but the automatic path cannot fire at all in-season.
- Evidence: source-verified; pure-function probe of the calendar.

## What works

- Both paths use the same settlement once key and marker, so a credit cannot be paid twice:
  - `ecosystemSettlementOnceKey` (`src/farmbench/engine/ecosystem-markets.ts`, lines 457-472) keys `ecosystem:<fieldId>:<yearIndex>` (or the record id when no field).
  - `ecosystemSettlementMarker` writes `note: 'credits settled'` plus typed `settledYearIndex`/`settledDay` (lines 434-444).
  - `ecosystemCreditsSettled` reads the same marker (lines 400-408) and both Night paths plus the manual tool check it.
  - `postLedgerEntry` refuses to post a second entry with an existing once key (`ledger.ts`, lines 169-174).
- Manual path live caller: `settle_ecosystem_credits` (`advanced-systems.ts`, lines 2294-2396).
- Automatic path live callers: `expireEcosystemRecordsForState` <- `sweepComplianceFilings` <- `settlementSweepsNight` (`src/farmbench/engine/compliance.ts`, line 321; `src/farmbench/engine/finance/lending-night.ts`, lines 106-124) and `advanceFinancialLifecycles` <- `financialLifecyclesNight` <- `createFinanceSystem` (`src/farmbench/engine/financial-lifecycle.ts`, lines 63 and 246-326; `src/farmbench/engine/finance/lifecycle-night.ts`, lines 30-39; `src/farmbench/engine/finance-system.ts`, lines 160 and 183). Both run every Night.

## What is broken

1. **The automatic path is unreachable in a 365-day attempt.** A record ends at `addYears(startedYearIndex, startedDay, contractYears)` = `{yearIndex: startedYearIndex + years, day: startedDay}` (`ecosystem-markets.ts#addYears`, lines 1022-1028). A one-season contract enrolled on year 0 day 1 ends year 1 day 1. `ecosystemRecordExpired` (lines 791-803) is false at year 0 day 365 and true only at year 1 day 1. Pure-function probe (`bun -e`, no simulation): `ends 1 1 expired@day365y0 false expired@day1y1 true`. The attempt clock never runs a Night in year 1: `advancePhase` rolls the year only after day 365 (`src/farmbench/engine/clock.ts`, lines 100-131) and the attempt loop runs while absolute day < 365 (`src/farmbench/season/attempt.ts`, lines 566-570, target at line 491). So `ECOSYSTEM_CREDITS_SETTLED` and `ECOSYSTEM_RECORD_EXPIRED` can never be emitted in a standard season, and the doc claim that the one-year option makes settlement reachable (`lat.md/marketing-channels.md`, line 69; `expireEcosystemRecordsForState` doc comment lines 828-833) is false for auto-settlement.
2. **The two automatic implementations diverge.**
   - `advanceFinancialLifecycles` (financial-lifecycle.ts lines 246-326) settles with the *current program price* (`ecosystemSettlementCents(record, program)`), does **not** check the CRP conflict, does **not** check `hasLedgerOnceKey` before posting, and still pushes a settlement notice and writes the marker even when `postLedgerEntry` silently no-ops on an existing once key (lines 263-294).
   - `expireEcosystemRecordsForState` (ecosystem-markets.ts lines 834-928) settles from the *verification quote* (`ecosystemSettlementCents(record)`), checks the once key first, and skips payment on a CRP conflict (lines 860-869).
   - Because `financialLifecyclesNight` runs before `settlementSweepsNight` in the Night composer (`finance-system.ts`, lines 160 and 183), the financial-lifecycle copy wins whenever both could act.
3. **Expiry pays in full without the permanence clawback** that the cancel path would charge (financial-lifecycle lines 252-296; contrast `cancel_ecosystem_enrollment`, `programs.ts` lines 1715-1836). In a multi-year attempt an early-expired record is paid, while cancelling the same record is fined twice the payment.
4. **Duplicate expiry logic.** `expireEcosystemRecords` (lines 806-826) and `expireEcosystemRecordsForState` (834-928) are re-implemented inline in `advanceFinancialLifecycles`; the two differ as above.

## Fix

- Make the one-season term actually end inside the season: either set the end to `startedDay - 1` of the following year (or day 365 of the enrollment year when the term is one year), or run one final settlement pass at the attempt horizon that advances a synthetic clock to the record end. Then both Night paths become live.
- Collapse both Night paths into one settlement helper (the `expireEcosystemRecordsForState` semantics with the once-key and CRP guards), and delete the inline copy in `financial-lifecycle.ts`.
- Choose one price authority for settlement (`ecosystemSettlementCents`) and use it everywhere.
- Apply `ecosystemPermanenceClawback` at expiry, or refuse auto-payment for records that have not met permanence and leave them to the cancel path.
