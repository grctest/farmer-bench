# Stage 4 — Payment

**Gate verdict: Fully functional** (Exposed, Executed, Effective, Observable-and-recoverable, Settled-and-durable, Repeatable pass for the live call).
Persona: seed `1`, `realism_v1`/standard/baseline, one share before day 30, 365-day horizon. All claims **source-verified**.

## Trace

| Field | Value |
|---|---|
| Public tool | `coop_capital_call` without `defer` (`registry/finance.ts`, order 36.2); duplicate payment has no tool of its own |
| Handler | `registry/finance.ts#coop_capital_call` pay branch (lines 2318–2377) |
| Mutation | posts one ledger entry; removes the call from `state.scheduled`; `coop.equityCents += callCents`, `coop.capitalCallCents += callCents`; refreshes `finance.cashCents` from the ledger; appends `NOTICE-COOP-CAPITAL-<id>` |
| Night caller | `settlementSweepsNight` → `coop-system.ts#settleDueCoopCapitalCalls` (line 116) posts the identical `coop_equity` debit / `cash` credit on the call's due day when cash covers it |
| Observation | success result reports `callId`, `callCents`, `dueDay`, `dueYearIndex`, `deferrals`, `deferralCap`, `capitalCallCents`, `ignoredArgs`; payable wall removes the item; `get_coop_equity` shows the raised equity |
| Ledger effect | `coop_equity` **debit** `callCents`, `cash` **credit** `callCents` (one posting, balanced) |
| Exact source symbol | `registry/finance.ts#coop_capital_call` lines 2333–2377; `coop-system.ts#settleDueCoopCapitalCalls` lines 578–624 |
| Evidence class | source-verified |

## Complete trace

1. Handler finds an outstanding call (`dueYearIndex <= current year`, `amountCents > 0`) or returns `NO_OUTSTANDING_CALL` (registry/finance.ts lines 2249–2266). It refuses with `INSUFFICIENT_FUNDS` and `enablingTool: borrow_operating_line` when `cashCents < callCents` (lines 2319–2331), so no partial payment is posted.
2. `postLedgerEntry` records exactly one posting: `coop_equity` debit / `cash` credit, memo `Co-op capital call <id>` (lines 2333–2345). Cash is re-derived with `accountBalanceCents(ledger, 'cash')`, not decremented by a separate counter.
3. The scheduled item is filtered out (`scheduled.filter(candidate => candidate.id !== item.id)`), which is the duplicate-payment guard: a second `coop_capital_call` finds no item and returns `NO_OUTSTANDING_CALL` with no mutation. The Night payer applies the same filter (coop-system.ts lines 602–604).
4. Co-op equity is raised by the same `callCents` that hits the ledger, preserving the invariant `coop.equityCents === accountBalanceCents(ledger, 'coop_equity')` (`state/invariants.ts` coop block, lines 283–292). The Night loop re-reads co-op state each iteration before posting (comment at coop-system.ts lines 574–577), so multiple calls in one pass cannot lose an increment.
5. No standing change is associated with payment; the default standing hit belongs to stage 5.
6. Durable across tick/year: the ledger posting is monotonic (`POST-` sequence) and equity is persisted; a paid call never reappears in the next season because the year-keyed id and guard key are distinct and the item was removed.
7. Caller-supplied `callPct`/`call`/`dueDay`/`dueYearIndex` are echoed in `ignoredArgs` and never influence the amount.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| One cash expense per payment | source-verified | `registry/finance.ts` lines 2333–2345; `coop-system.ts` lines 578–594 |
| Duplicate payment posts nothing | source-verified | both handlers filter the item; `NO_OUTSTANDING_CALL` at line 2259 |
| Equity/ledger parity maintained | source-verified | `state/invariants.ts` lines 283–292; increments at registry line 2361 and coop-system line 609 |
| Insufficient cash is a typed refusal | source-verified | `registry/finance.ts` lines 2319–2331 |
| Caller amount inputs ignored | source-verified | `registry/finance.ts` lines 2235–2240, 2375 |

## Notes

Payment and default both write `coop_equity` through `postLedgerEntry`, but their economics differ: payment builds equity with cash, default impairs it with a loss and a payable (stage 5).
