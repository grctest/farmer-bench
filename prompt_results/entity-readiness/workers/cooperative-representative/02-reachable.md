# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Membership cost | `COOP_MEMBERSHIP_SHARE_CENTS = 100000` (`src/farmbench/engine/coop.ts:16`) | source-verified |
| Patronage | `COOP_PATRONAGE_CENTS_PER_BU = 5` and `PATRONAGE_CASH_PCT` (`coop.ts:19`, `:28`-family) | source-verified |
| Capital call | `COOP_CAPITAL_CALL_PCT = 0.1`, issue day 30, 14-day notice (`coop.ts`) | source-verified |
| Equity valued | `coopEquityValueCents` (`coop.ts:129`) | source-verified |

## Trace

- Tool: coop actions
- Mutation: coop equity, cash
- Night: `settleDueCoopCapitalCalls` (`src/farmbench/engine/coop-system.ts`)
- Symbols: `coopEquityValueCents`, `capitalCallCents`
- Class: source-verified

## Assessment

Pass: capital calls settle at Night, not by agent tool.
