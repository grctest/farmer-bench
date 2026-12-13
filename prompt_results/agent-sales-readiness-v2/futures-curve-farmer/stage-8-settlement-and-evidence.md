# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show any curve or carry value landing in cash,
receivables, NAV or buyer standing, or is the curve absent?

**Verdict: Functional in source; not re-probed.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Entry cash | margin debit / cash credit plus exchange fee | `src/farmbench/tools/registry/markets.ts:1226-1247` |
| Close cash | balanced settlement of margin + P&L | `src/farmbench/engine/market-system.ts:1197-1236` |
| Roll cash | settle near leg, post deferred margin, fee | `src/farmbench/tools/registry/advanced-systems.ts:1565-1594` |
| NAV | margin at par; P&L through marketing/other_income | `src/farmbench/engine/scoring.ts:159`, `:1099` |
| Expiry | settles at the stored expiry, cash-settled | `src/farmbench/engine/market-system.ts:2000-2075` |
| Night authority | futures settlement runs in the night phase | `src/farmbench/engine/market-system.ts:552-560` |

## Trace

A carry trade is expressible: buy the deferred contract cheaply (or short the
dear one), roll, and realize the spread through the roll's balanced postings.
The curve differential enters cash as P&L at close/roll/expiry, and NAV sees
it through the ledger. Whether a particular seeded year offers a profitable
curve shape is a run-time question.

No dispatcher probe was run in this batch (`--seed 1` runtime not re-probed),
so the 365-day curve/carry P&L is not measured here.

## What works

- Curve, carry and roll all settle through real ledger postings.
- Expiry is cash-settled with no inventory side effects.

## What is broken

- Position id collisions can misroute a later close/roll (FC-1).

## Fix

See FC-1.

## Evidence class

source-verified (runtime effect not re-probed).
