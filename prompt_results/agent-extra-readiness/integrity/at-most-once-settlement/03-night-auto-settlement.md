# Stage 3 — Night auto-settlement

Question: when the agent advances to Night, do the finance passes settle the same verified record, and can that actually happen in a 365-day season?

## The two Night settlement writers

Both are wrapped by the Night composer `createFinanceSystem` (`src/farmbench/engine/finance-system.ts`), which runs only when `clock.phase === 'night'`.

### A. Lifecycle pass (runs first)

Caller chain:

```
createStandardSystems (src/farmbench/engine/systems.ts)
  → createFinanceSystem (src/farmbench/engine/finance-system.ts, line 160)
    → financialLifecyclesNight (src/farmbench/engine/finance/lifecycle-night.ts)
      → advanceFinancialLifecycles (src/farmbench/engine/financial-lifecycle.ts)
        → ecosystem block, lines 246–315
```

Behaviour per record: if not `ecosystemRecordExpired(record, clock.yearIndex, clock.day)` → untouched. If expired and `verified`:

- already `ecosystemCreditsSettled` → mark `expired`, no payment;
- else resolve `program` from `ctx.ecosystemPrograms`; if found and `ecosystemSettlementCents(record, program) > 0` → `postLedgerEntry(cash debit / other_income credit, ecosystemSettlementOnceKey(record))`, push `ECOSYSTEM_CREDITS_SETTLED`, write `ecosystemSettlementMarker`, mark `expired`;
- if no programme (or zero payment) → fall through to the generic expiry branch (lines 298–313): mark `expired`, push `ECOSYSTEM_RECORD_EXPIRED`, **no payment**.

`ecosystemPrograms` is supplied in every standard/dispatcher run: `catalogSystemOptions` (`src/farmbench/engine/systems.ts`, lines 109–111) returns `catalog.ecosystemMarkets.programs`, the dispatcher passes it (`src/farmbench/runner/dispatcher.ts`, lines 435–441), and the facade does too (`src/farmbench/engine/facade.ts`, line 305).

### B. Compliance sweep (runs later)

Caller chain:

```
createFinanceSystem (src/farmbench/engine/finance-system.ts, line 183)
  → settlementSweepsNight (src/farmbench/engine/finance/lending-night.ts, line 106)
    → sweepComplianceFilings (src/farmbench/engine/compliance.ts, line 316)
      → expireEcosystemRecordsForState (src/farmbench/engine/ecosystem-markets.ts, line 834)
```

Behaviour: `expireEcosystemRecords` flips enrolled/pending/verified records to `expired` at term end; only records that are **newly** expired and were `verified` before are paid, at `ecosystemSettlementCents(record)` (the frozen `settlementQuoteCents`, no programme), with the same once key and marker. It pre-checks `hasLedgerOnceKey` before posting.

## The reachability defect (F-01, High)

Term end is always in a later crop year:

- `ecosystemEnrollmentRecord` (`src/farmbench/engine/ecosystem-markets.ts`, line 206) computes `ends = addYears(yearIndex, day, contractYears)`; `addYears` (lines 1021–1028) returns `{ yearIndex: yearIndex + years, day }`.
- `contractYears >= 1` is enforced (`ecosystemEnrollmentRecord`, lines 203–205), including for the one-season helper `ecosystemEnrollmentRecordForSeason` (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1`).
- `ecosystemRecordExpired` (lines 791–803) is true only when `yearIndex > endsYearIndex` or `yearIndex === endsYearIndex && day >= endsDay`.

A record enrolled on year 0, day D therefore expires on year 1, day D at the earliest. The benchmark season starts at `{ yearIndex: 0, day: 1 }` (`src/farmbench/engine/clock.ts#initialClock`) and runs 365 days, days 1–365 (`src/farmbench/runner/scripted-day-loop.ts#runScriptedFarmYearDays`, line 696; default horizon 365 at `src/farmbench/runner/personas.ts#runPersona`, line 761; the `farm-year-1y` scenario is `days: 365` in `src/farmbench/runner/scenario-library.ts`). The clock only reaches year 1 day 1 after the Night of day 365, which the season loop never processes (`advancePhase`, `src/farmbench/engine/clock.ts`, lines 122–130).

Consequence: for every in-season enrollment, neither Night pass can ever see `ecosystemRecordExpired === true` inside a scored 365-day season. The Night auto-settlement path is live code but unreachable in the benchmark. This contradicts:

- `lat.md/marketing-channels.md#Ecosystem markets` line 69 ("so settlement is reachable in a season"),
- the comment on `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` ("makes term-end settlement reachable in 365 days", `src/farmbench/engine/ecosystem-markets.ts`, lines 100–103, 71–72),
- the comment on `expireEcosystemRecordsForState` ("makes auto-settlement reachable in the default ruleset", lines 828–833).

Only `--days > 365` runs (the season CLI accepts up to 3650) or a loaded multi-year save can reach the Night path.

## The ordering defect (F-02, Medium)

Even in a multi-year run, the lifecycle pass runs before the compliance sweep, and it expires verified records regardless of whether it could pay them. Without `ecosystemPrograms` (a supported configuration: `FinanceSystemOptions.ecosystemPrograms` is optional and `hasEcosystemPrograms` is exposed by the facade), the record is marked `expired` with no marker and no payment; the later quote-based pass only pays records that are **newly** expired and were `verified` in the input state (lines 849–857), which is no longer true. The documented "default ruleset without the optional ecosystem programme" fallback can therefore never pay. The same happens when `creditsIssued` is 0 or the programme was removed from the catalog.

## Other seam problems

- **F-09 (Low): two price sources under one once key.** Lifecycle and explicit tool use `ecosystemSettlementCents(record, program)` (live catalog price); the sweep uses `ecosystemSettlementCents(record)` (frozen `settlementQuoteCents`). Whichever runs first wins.
- **F-04 (Low): the lifecycle pass does not pre-check the once key.** It calls `postLedgerEntry` with the once key and, even when that call short-circuits (`ledger.ts`, lines 169–174), it still pushes a `ECOSYSTEM_CREDITS_SETTLED` notice, appends the id to `settledEcosystemIds`, and writes the marker. A record with an existing once key but no marker (shared field-year record, migrated save) is reported settled without cash.
- **No settlement notice for marker-only expiry**: an already-settled record that expires is not announced (no notice in the `ecosystemCreditsSettled` branch).

## What works

- Both passes share the record-completion marker check and the one field-year once key, and both write the typed marker after paying.
- The ledger posting is balanced and `cashCents` is re-derived from the ledger.
- In a multi-year run, the lifecycle pass settles exactly once per field-year and marks the record expired.

## How to fix

1. Make term end reachable in-season: for one-season enrollments set `endsYearIndex/endsDay` to a day inside the season (for example the enrollment anniversary clamped to day 365, or a fixed settlement day), or run the ecosystem expiry/settlement check on day 365 for every verified record with a due term.
2. If the design is deliberately settle-at-term-end, stop documenting it as reachable in a season and route the agent to the explicit tool.
3. Delete the duplicate settlement authority: keep one Night writer (prefer the quote-based, pre-checked `expireEcosystemRecordsForState`) and let `advanceFinancialLifecycles` only expire, or vice versa. Ensure the survivor pays before expiring.
4. Pre-check `hasLedgerOnceKey` in the lifecycle pass before emitting the settlement notice/marker.
