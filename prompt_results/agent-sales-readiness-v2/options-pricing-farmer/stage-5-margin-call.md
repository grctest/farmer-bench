# Stage 5 - Margin call

Does `optionMarginCallCents` raise a real cash debit for a short position, with
`settleOptionPosition` closing it?

**Verdict: Functional on the debit; missing a cure/liquidation path.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Call amount | `max(0, round(underlying * qty * maintenancePct/100) - margin)` | `src/farmbench/engine/options.ts:541-561` |
| Maintenance rate | `OPTION_MAINTENANCE_MARGIN_RATE = 0.2` | `src/farmbench/engine/options.ts:371-380` |
| Night posting | margin debit / cash credit, no affordability check | `src/farmbench/engine/market-system.ts:2124-2175` |
| Margin bookkeeping | posted margin increased by the call so it is charged once per shortfall | `src/farmbench/engine/market-system.ts:2140-2155` |
| Manual settle | `settle_option` refuses an early short close | `src/farmbench/tools/registry/advanced-systems.ts:1165-1184` |
| Auto settle | expiring options settle or expire in the finance lifecycle | `src/farmbench/engine/financial-lifecycle.ts:78-140` |
| Cash flow | margin released on settlement, premium not paid twice | `src/farmbench/engine/options.ts:513-539` |

## Trace

The call is a real ledger posting, not a notice, and the margin balance on the position is updated so the same shortfall is not charged twice. Settlement (manual at/after expiry or automatic in the Night lifecycle) releases margin and books the exercise/expiry cash exactly once.

The gap: unlike futures, there is no cure window, no deadline and no forced liquidation. `postOptionMarginCalls` debits cash unconditionally; if cash is insufficient the ledger still posts and `finance.cashCents` can go negative, with only the bankruptcy counters responding later. A short can also not be closed early by the agent.

## What works

- Real cash debit and margin accounting; idempotent per shortfall.
- Expiry settlement is automatic and balanced.

## What is broken

- No affordability gate, cure path or forced close (OP-1, Medium).

## Fix

Mirror the futures pattern: record a call with a deadline, refuse or partially cover when cash is short, and liquidate the short at the engine mark after the deadline.

## Evidence class

source-verified.
