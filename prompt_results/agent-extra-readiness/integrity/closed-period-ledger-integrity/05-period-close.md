# Stage 5 — Period close

**Question.** Does `closePeriod` seal the period against later mutations?

**Verdict.** Only against postings at the closing tick. The close posts one balanced closing entry and sets `closed`/`closedAtTick`, but the very next posting at a later tick returns a ledger with those fields removed, and the per-year `period_closed:<year>` marker is never consulted by a posting path. The close also rewrites the income/expense accounts that tax and the P&L reports read, which is a semantic side effect, not a bookkeeping seal. Findings: **F1**, **F3** (High), **F4**, **F6** (Medium), **F2** (High, stage 7).

## What the design promises

- `lat.md/finance.md#Ledger` (finance.md:15): "Closing a period freezes further postings".
- `lat.md/finance-night.md#Transfers and compliance` and the Night docs do not mention a period-close pass; the close is a tool, not a Night subsystem.
- `lat.md/tool-catalog.md` (tool-catalog.md:52): `close_period` posts the entries "once per year … and publishes a trial balance, keeping the ledger postable thereafter via an application marker".
- `lat.md/tests/unit-engine.md` (unit-engine.md:4385): "Verifies period close watermark: rejects postings at the closed tick but allows the next period; a second close at a later tick moves the watermark; persists the seal and reports period status from the watermark."

The last two already state the design: the close is a watermark, not a lock. The `finance.md` sentence is the one that overstates it.

## What the code does

`src/farmbench/engine/ledger.ts#closePeriod` (ledger.ts:609–657):

1. `assertLedgerBalanced(ledger)` (614).
2. Walk the chart; for every non-zero income account add a debit (for a positive credit-normal balance) and accumulate `closeTotal += balance`; for every expense account add a credit and `closeTotal -= balance` (617–635). The income/expense accounts themselves are used as the closing legs; there is no separate income-summary account and no year tag or `onceKey` on the posting.
3. If there are no entries, return `{ ...ledger, closed: true, closedAtTick: clock.ticks }` **without posting anything** (636–638) — see **F8**.
4. Otherwise credit (profit) or debit (loss) `retained_earnings` by `closeTotal` (639–651).
5. `postLedgerEntry(ledger, clock, memo, entries)` and then set `closed: true, closedAtTick: clock.ticks` on the result (652–656).

The only live caller is the `close_period` tool:

- `src/farmbench/tools/registry/finance-tax.ts#close_period` (finance-tax.ts:379–439), registered through `financeTaxToolEntries` (finance-tax.ts:43) and spread into `financeToolEntries` (`finance.ts`:735), admitted by `TOOL_REGISTRY` (`tools/registry.ts`:844–905, `isAgentAdmitted` 962–964), phase `M/A/E` (finance-tax.ts:385).
- It computes `marker = period_closed:<clock.yearIndex>` (391), checks `applications.includes(marker) || watermarkSealed` and returns `ALREADY_CLOSED` (393–403), calls `closePeriod` (404–408), appends the marker and a `PERIOD_CLOSED` notice (410–427), and returns `closedAtTick`, `trialBalanceCents(ledger)` and `buildBalanceSheetReport(ledger)` (430–435).
- `get_balance_sheet` (finance-tax.ts:443–477) reports `closed` from the marker list, `closedAtTick` from the ledger and `postable` from the watermark (461–472).

There is **no** close call in the Night composer (`createFinanceSystem`, finance-system.ts:130–160, runs only when `clock.phase === 'night'`), in the tick pipeline, or at the year boundary. A season only closes a period if the agent explicitly calls the tool.

## What works

- The closing entry is balanced by construction and is validated by `postLedgerEntry` and `assertLedgerBalanced`.
- Income and expense balances are cleared to zero and `retained_earnings` absorbs the net; the property test `tests/property/engine/ledger.test.ts`:100–140 checks `profitAndLossCents(closed) === 0`, `retained_earnings` equals prior retained plus prior P&L, cash unchanged, and the balance sheet still reconciles.
- The tool refuses a second close for the same `yearIndex` while the marker is present, and it refuses while the watermark still seals the current tick.
- A non-empty close is journaled like any other posting, so the trial balance and the balance sheet immediately after it are consistent.

## What is broken or missing

### F1 (High) — the seal is discarded by the next posting

`postLedgerEntry` returns `{ accounts, postings, nextPostingSequence }` (ledger.ts:259–263) and does not carry `closed` or `closedAtTick` forward. After a close at tick T, the first posting at tick T+1 (any later phase, any Night settlement, any tool) silently clears the seal. The marker in `programsState.applications` remains, but no posting path reads it: a repo-wide grep for `period_closed` finds only finance-tax.ts:391 and 451. So after one later posting:

- the ledger no longer rejects postings by tick at all: the seal is gone, so only the live monotonic clock stands between a caller and a posting at a tick at or before T;
- `get_balance_sheet` reports `closed: true` (marker), `closedAtTick: null`, `postable: true` (finance-tax.ts:461–472);
- the dashboard reports `closed: false` because it reads `ledger.closed` directly (`src/_elysia/app/src/sessions/observation.ts`:1778; `runs.ts`:778).

The committed test `tests/unit/engine/period-close-watermark.test.ts`:24–44 asserts exactly this reopening: after `closePeriod`, a posting at `laterClock` succeeds. Its header comment (line 1) says "not a permanent lock". The documented guarantee "Closing a period freezes further postings" is therefore cosmetic beyond one tick.

**Fix.** Keep a monotonic seal that postings cannot erase. Options: (a) in `postLedgerEntry`, preserve `closed`/`closedAtTick` in `next` and add an explicit `reopenPeriod`/`openPeriod` transition (tool) that clears them with a journal record; (b) replace the single watermark with a persisted `closedPeriods: { yearIndex, closedAtTick, trialBalanceHash }[]` and reject any posting whose tick falls at or before the last closed tick for that year unless an explicit reopen is recorded; (c) at minimum, have `postLedgerEntry` consult the `period_closed:<year>` marker (via a helper owned by ledger.ts, not by the tool) so clearing the watermark cannot bypass the per-year record. Add an invariant in `assertLedger` (`state/invariants.ts`:1233) requiring marker ↔ watermark agreement.

### F3 (High) — closing entries are indistinguishable from operating entries

The closing legs debit the income accounts and credit the expense accounts (ledger.ts:620–634). Every posting-based reader treats them as ordinary activity:

- `taxYearIncomeCents` (`src/farmbench/engine/tax.ts`, tax.ts:130–146) sums credits minus debits over `TAX_INCOME_ACCOUNTS`; the close's debits drive the year's measured ordinary income to zero. It is called by `measuredTaxIncomeCents` (tax.ts:163–165), used by `stateDerivedTaxPosition` (tax.ts:400–417) for `file_tax_return` (`finance-tax.ts`:232–241), and by the Night audit `taxAuditNight` (`src/farmbench/engine/finance/tax-audit-night.ts`:50, 70–72).
- Because the measure is tick-windowed (start of the current year), a close early in year N also debits year N−1 income inside year N's window, understating year N income by the carried amount.
- `buildFinancialReport` → `totalsForWindow` (`src/farmbench/engine/financial-report.ts`:151–218) also includes the closing legs, so `get_financial_report` (observe.ts:635–646) and `get_cash_flow_statement` (finance-tax.ts:479–508) report revenue 0, expenses 0 and net 0 for the year-to-date window after a close; a shorter window that contains the close but not all the postings it reverses can even report negative revenue/expenses. Yesterday's result alert (`src/farmbench/engine/observe-alerts.ts`:483–486) and the farm-plan comparison (`src/farmbench/engine/farm-plan.ts`:183) read the same function.

Consequence: an agent can call `close_period` before `file_tax_return` and have the tax due on ordinary income computed from a zeroed measure, while the books still "balance". The close is economically meaningful but its postings carry no marker that distinguishes them from operations.

**Fix.** Tag closing postings (e.g. `LedgerPosting.kind = 'period_close'` or `onceKey = period_close:<year>`) and exclude them in `taxYearIncomeCents` and `totalsForWindow`; or close through dedicated contra accounts (income-summary) that are not in `TAX_INCOME_ACCOUNTS` and not in the report's `isIncludedAccount` set. Independently, gate `close_period` to the year-end window, or refuse it while an unfiled return exists for the year.

### F4 (Medium) — three "closed" authorities

The marker (`applications`), the watermark (`ledger.closedAtTick`) and the trial balance are independent. No invariant checks them together (`assertLedger`, invariants.ts:1233–1271, validates balance, posting ids, `nextPostingSequence`, cash and term loans only). `get_balance_sheet` can report `closed: true` and `postable: true` simultaneously; the dashboard reports `closed: false` at the same moment. See stage 7.

### F6 (Medium) — no day guard and no reopen

`close_period` is available on any day in M/A/E (finance-tax.ts:385). An early call permanently stamps `period_closed:<year>`: the tool will refuse every later close that year even after the ledger has been reopened by new postings (finance-tax.ts:397–403), and there is no `reopen_period` tool (the only tool names containing "period" are `close_period`; `reopen_negotiation` is unrelated). The desktop/web copy says "The accounting period is closed. Reopen it before posting." (`src/_astro/src/game/language.ts`:851), advertising a reopen that does not exist.

**Fix.** Restrict `close_period` to day ≥ 365 (or a year-end window), or add a `reopen_period` tool that removes the marker and clears the watermark with a notice and, optionally, a reversing posting. Update the UI copy.

## Evidence used

- source-verified: ledger.ts:609–657, 150–266; finance-tax.ts:379–477; finance-system.ts:130–160; observe.ts:635–646; financial-report.ts:151–218; tax.ts:130–165, 400–410; tax-audit-night.ts:19–72; observe-alerts.ts:483–486; farm-plan.ts:183; invariants.ts:1233–1271.
- static-chain: `close_period` tool → `closePeriod` → `postLedgerEntry`; later posting → `postLedgerEntry` → seal dropped; `file_tax_return` → `stateDerivedTaxPosition` → `measuredTaxIncomeCents` → `taxYearIncomeCents` → closing debits.
- committed-artifact: `tests/unit/engine/period-close-watermark.test.ts`:1, 24–50; `tests/property/engine/ledger.test.ts`:100–140; `lat.md/finance.md`; `lat.md/tool-catalog.md`; `lat.md/tests/unit-engine.md`.
