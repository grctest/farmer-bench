# Stage 2 — Posting

## Question

Does `postLedgerEntry` validate that debits equal credits before mutating state, and is it reachable on live paths?

## Intended contract (docs)

`lat.md/finance.md#Ledger` (line 11) states that `postLedgerEntry` "rejects unbalanced postings" and that every money movement is a balanced posting against the fixed chart. `lat.md/events-markets#Contracts and futures` (line 17) extends the same requirement to balanced margin-release and P&L postings, so an adverse hedge cannot throw an unbalanced-ledger error.

## What works

- **Balance is enforced inside the mutation choke point.** `src/farmbench/engine/ledger.ts#postLedgerEntry:127-181` calls `validateEntries(entries)` at line 133 and then sums debits/credits, throwing `TypeError` at lines 145–149 when they differ — before the `state.ledger.accounts` map at lines 151–169 and the journal append at line 180. This is not advisory: the state object is only rebuilt after validation.
- `validateEntries` (`:372-392`) also rejects fewer than two entries, unknown account ids, repeated accounts, and non-positive or unsafe-integer amounts. Posting ids are journal-index-derived (`POST-00000N`, line 172), so the journal is append-ordered.
- **It is genuinely live, not a published-only helper.** Live callers were traced across the engine and tool registry: `src/farmbench/engine/finance/night-*.ts` settlement passes, `src/farmbench/engine/credit.ts`/`finance.ts`, `src/farmbench/engine/coop-system.ts:94`, `src/farmbench/engine/market-system.ts`, `src/farmbench/tools/registry/finance.ts` (10 call sites, e.g. `:336, :400, :461, :480, :502, :770, :1326, :1417, :1620, :2003`), `markets.ts`, `insurance.ts:432,783`, `labor.ts`, `machinery.ts` (5 sites), `advanced-systems.ts` (11 sites), `storage.ts`, `logistics.ts`, and `src/farmbench/runner/difficulty.ts:124`. The function is exported on `src/farmbench/public/engine-finance.ts:141-148`.
- The 365-day `--seed 1` dispatcher season produced 393 postings with `assertLedgerBalancedPasses: true` and `sheetBalanced: true`, so the live posting churn stays balanced in cash and state.

## What is broken or missing for an AI agent

- **The agent cannot post directly with caller-supplied entries.** All 100+ `postLedgerEntry` call sites are inside engine helpers or tool handlers that derive entries from state; no tool exposes an entries array. An agent that wants to post a manual journal entry has no public route. That is safe for balance, but it means the "inject an unbalanced posting" probe must use the engine API (stage 6), not a tool call.
- Balance validation is **local to each posting** and does not consult period state: `postLedgerEntry` takes only `(ledger, clock, memo, entries)` (`:127-132`). A balanced posting is accepted regardless of the clock's day relative to any prior close (stage 7).
- The posting id is derived from `ledger.postings.length` (`:172`), not from the clock, so a backdated posting appended later still receives a fresh sequential id rather than colliding with the period it claims to belong to.

## Fix

1. Keep the existing debit/credit check; add a period check in the same pre-mutation block once `LedgerState` carries a closed marker (see [F1](findings-and-fixes.md)), e.g. reject when `clock.day <= ledger.closedThroughDay` unless the posting is the close posting itself.
2. If manual journal entries are intended to be agent-visible, add a narrow `post_journal_entry` tool that forwards a validated `LedgerEntry[]` to `postLedgerEntry` and returns the new posting id — never a raw ledger-state replacement argument.
3. Derive posting identity from `(period, journal index)` rather than only array length if backdated postings are to be distinguishable in audits.

## Evidence citations

`src/farmbench/engine/ledger.ts#postLedgerEntry:127-181`, `#validateEntries:372-392`; `src/farmbench/public/engine-finance.ts:141-148`; `src/farmbench/tools/registry/finance.ts:336,400,461,480,502,770,1326,1417,1620,2003`; `src/farmbench/engine/coop-system.ts:94`; `src/farmbench/runner/difficulty.ts:124`; `tests/unit/engine/ledger.test.ts:25-82`; `--seed 1` probe fields `unbalancedProbe`, `season.finalPostingCount`.
