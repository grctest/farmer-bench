# Stage 5 — Period close

## Question

Does `closePeriod` seal the period against later mutations, and is there a persisted closed-period state consulted by `postLedgerEntry`?

## Intended contract (docs)

`lat.md/finance.md#Ledger` (line 11) says `closePeriod` plus `trialBalanceCents` "verify a closed period." `lat.md/finance-night.md#Transfers and compliance` (lines 25–29) lists the night-settlement postings (patronage, theft, grants, CRP rental, inspections, notices) but names no period-close subsystem. `lat.md/design-decisions#Hash order` (lines 25–29) says night finance order is hash order and part of run identity.

## Observed result (fixed-seed persona probe)

The probe built a ledger from `createLedgerState`, posted a 1,000,000 opening and a 50,000 sale, called `closePeriod` with a day-365 night clock, then posted a balanced day-1 posting.

| Step | Postings | P&L (cents) | Retained (cents) | Cash (cents) | Crop-sales trial row |
|---|---|---|---|---|---|
| Before close | 2 | 50,000 | 0 | 1,050,000 | 50,000 |
| After `closePeriod` | 3 | 0 | 50,000 | 1,050,000 | 0 |
| After post-close posting | 4 | 0 | 50,000 | 1,040,000 | 0 |

`closePeriod` itself is mechanically correct: `src/farmbench/engine/ledger.ts#closePeriod:325-370` walks income/expense accounts, closes them into `retained_earnings` with one balanced posting via `postLedgerEntry` (`:369`), leaves cash untouched, and is idempotent when there is nothing to close (`entries.length === 0` returns the same ledger at `:355`; probe `secondCloseIsNoop: true`).

## What is broken or missing for an AI agent

- **It seals nothing.** `LedgerState` has exactly two keys — `accounts`, `postings` (`ledger.ts:47-51`; probe `ledgerStateKeys` identical before close, after close, and after the 1460-tick season). `closePeriod` returns a new ledger with the same shape; it writes no `closedThroughDay`, `closedPeriods`, or seal hash. `postLedgerEntry` (`:127-181`) reads only `ledger.accounts` and `ledger.postings`, so it cannot consult a close fact that does not exist.
- **No production caller.** Repository-wide trace: `closePeriod` appears only at its definition (`ledger.ts:329`) and in `tests/property/engine/ledger.test.ts:12,128,203`. It is absent from `src/`, `scripts/`, and every public barrel (`public/engine-finance.ts:141-148`). The canonical system order (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35`) contains no close/period system, and `src/farmbench/engine/finance-system.ts#createFinanceSystem:75` composes lifecycle/household/insurance/payroll/tax/obligations/transfers/compliance/lending passes with no close pass.
- **Observable in the season:** after 1460 ticks the probe found `closeLikePostingCount: 0` (no posting memo matching `/close|period/i`) and a non-zero year-end P&L of −1,760,139 cents. If any close had run, P&L would be zero and a close posting would exist.
- No tool exposes period close, and no observation surfaces a closed marker (stage 1), so the agent cannot even ask "is this period closed?"

## Fix

1. Extend `LedgerState` (`src/farmbench/engine/ledger.ts:47-51`) with `closedThroughDay: number` (init `-1` in `createLedgerState:114-124`) and add a `reopenAuthorizations` list for audited exceptions.
2. In `postLedgerEntry` (`:127-181`), after `validateEntries` but before the accounts map, reject a posting whose `clock.day <= ledger.closedThroughDay` with `TypeError('ledger period is closed')`, unless it is the close posting produced by `closePeriod` or is listed in a reopen authorization.
3. Make `closePeriod` stamp `closedThroughDay = clock.day` on the ledger it returns and record the close posting id in a `periodClose` field.
4. Wire `closePeriod` into a new night subsystem (e.g. `src/farmbench/engine/finance/period-close-night.ts` composed by `createFinanceSystem:75`) at year-end day, add its name to `CANONICAL_SYSTEM_ORDER` (`tick.ts:18-35`) with golden review because order is hash order, and export `closePeriod` on `public/engine-finance.ts:141-148`.
5. Add seed-1 assertions to both ledger test files: a second posting into a closed day must throw, and the 365-day season must contain exactly one close posting with zero income/expense trial rows afterward.

## Evidence citations

`src/farmbench/engine/ledger.ts#LedgerState:47-51`, `#createLedgerState:114-124`, `#postLedgerEntry:127-181`, `#closePeriod:325-370`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35`; `src/farmbench/engine/finance-system.ts#createFinanceSystem:75`; `tests/property/engine/ledger.test.ts:100-140`; `--seed 1` probe fields `periodCloseProbe`, `season.closeLikePostingCount`, `season.profitCents`.
