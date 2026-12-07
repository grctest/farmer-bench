# Stage 5 - Capital calls

Does `settleDueCoopCapitalCalls` remove real cash on the due date?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Engine issue | `scheduleEngineCoopCapitalCall` (`src/farmbench/engine/coop-system.ts:114-140`) on day 30 | source-verified |
| Terms | `coopCapitalCallTerms` (`:91-106`): 10% of equity, due after 14-day notice | source-verified |
| Settlement | `settleDueCoopCapitalCalls` (`:341-462`) | source-verified |
| Night caller | `src/farmbench/engine/finance/lending-night.ts:128-130` inside `settlementSweepsNight` | source-verified |
| Tool | `coop_capital_call` (`src/farmbench/tools/registry/finance.ts:1938-2030`) | source-verified |
| Tool | `schedule_coop_capital_call` (`finance.ts:2034-2134`) | source-verified |
| Default | `settleOverdueCoopCalls` + `applyCoopCallDefault` (`coop-system.ts:195-299`) | source-verified |
| Ledger | debit `coop_equity`, credit `cash` (`:413-429`) | source-verified |
| Observable | scheduled item in `get_upcoming_obligations` and observation | source-verified |

## Trace

- Membership: `join_coop` buys shares at 100,000c each and debits `coop_equity` (`finance.ts:1854-1933`).
- The world issues a call on day 30 (`coop-system.ts:114-140`) with a year-derived guard key, so a repeated Night cannot double-schedule.
- On the due day the Night pass pays if cash is available, posting cash out and equity up, and removes the scheduled item (`:430-459`).
- Insufficient cash defers by 7 days with a notice; after the cap `settleOverdueCoopCalls` writes down up to 5% of equity, docks 10 standing, and records a recoverable debt key (`:195-275`, `:283-299`).
- The agent can also pay early through `coop_capital_call` or pay defaulted debt through `pay_coop_call` (`finance.ts:2247-2325`).

## Result

Functional. Real cash moves, the ledger and state equity agree, and the default path is recoverable. Minor defects: stale snapshot across multiple calls in one night (F37-04) and the deferral-cap off-by-one (F37-05).
