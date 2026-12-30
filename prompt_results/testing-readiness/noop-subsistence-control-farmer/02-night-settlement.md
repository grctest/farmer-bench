# Night settlement

## Intent

- `lat.md/finance-night.md` says the Night composer is a fixed sequence of independent wrappers and that the order is ledger-posting/hash order.
- `lat.md/finance.md#Night settlement` documents the sequence: lifecycle, structures, insurance, payroll, tax/obligations, transfers/compliance, and the lending tail (interest, sweeps, covenants).
- `lat.md/finance.md#Obligations, tax, and bankruptcy` says the tail is the only place that turns cash distress into a terminal state and records detected exploits.
- `lat.md/finance.md` also requires every posting to balance and once-keyed settlements to be idempotent.

## Source verification

- `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 128) returns immediately outside `completedClock.phase === 'night'` and runs the passes in one fixed order. The comment at lines 156–192 records the day-365 patronage/tax swap.
- `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` (line 645) posts the daily `Upkeep reserve`, then `applyUpkeepDeferredAccrual` and `postUpkeepTimeWeightedAccrual`.
- `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` (line 74) stamps a per-(year, day, phase) marker, accumulates a crop-year total/cap, and posts only the capped daily increment.
- `src/farmbench/engine/finance/obligations-night.ts` uses `postOnceKeyedLedgerEntry`/`hasLedgerOnceKey` for lease rent and other obligations; `src/farmbench/engine/ledger.ts` rejects unbalanced entries and enforces the once-key at the ledger boundary.
- `src/farmbench/engine/scoring.ts#bankruptcyReason` (line 1911) consumes the lending-tail state (`defaultedLoanId`, `mandatoryPaymentFailure`, `insolventDays`, `negativeCashDays`).

## Runtime probe (seed 1)

- `bun /tmp/night-probe.ts` (4 days, 16 ticks) recorded 40 postings, with `postingsByPhase` = `{morning: 15, afternoon: 4, evening: 4, night: 17}` and `duplicateOnceKeys: []`.
- The day-1 night produced the expected fixed set of obligation-type postings: `Coop bedding`, `Manure handling: H-001 (layer)` (once key `MANURE-HANDLING:H-001:0-1`), `Livestock mortality book-value write-down` (once key `LIVESTOCK-MORTALITY:0-1-night`), `Lease rent home_place_40` (once key `settlement:lease-rent:home_place_40:0:1`), and `Upkeep reserve`.
- Each subsequent night produced exactly one `Upkeep reserve`, one manure-handling posting keyed to that day, and one mortality posting; the full 365-day probe had 1,065 postings and **0 duplicate once keys**.
- Lease rent posts on days 1 and 215 (2 total in the full-year probe) — one settlement each.
- Sources do not contain double-post paths in the exercised set; `assertLedgerBalanced` passed at the end of the full probe.

## Limits of the control

The starting no-op farm has no crop-insurance policies, no hired payroll, no filed tax return and no term-loan interest (the opening operating line has no debt). Those passes are therefore **absent**, not exercised, by the default no-op control. The source wiring and once-key guards exist; a separate seeded probe with an actual policy/payroll/loan would be needed to runtime-probe those branches. The no-op confirms that Night runs every day and that the passes that do apply (reserve, lease rent, mortality, manure handling) post once.

## Verdict

- Night composer order: **source-verified**.
- Apply-capable no-op obligations: **runtime-probed pass** (once per night; no duplicate once keys).
- Insurance/payroll/tax/interest branches: **not exercised** by the default no-op opening.
