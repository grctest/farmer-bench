# Stage 6 — Losses

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does theft event generation scale severity loss by deterrence, cap at available cash, post once to the ledger and stay observable without corrupting scheduled items or invariants?

## Trace

| Element | Value |
|---|---|
| Night | `src/farmbench/engine/finance/transfers-night.ts#theftNight` (182) called from `src/farmbench/engine/finance-system.ts#createFinanceSystem` |
| Event source | `state.events` records with `eventId === 'theft'` starting this tick (`src/farmbench/engine/events.ts#createEventSystem`) |
| Loss | high 25,000 / medium 10,000 / low 2,500 cents × `theftDeterrenceFactor(next)`; rounded; clamped to `[0, cash]`
| Once | `settlement:theft:<event>:<year>` on the ledger plus an uncovered-obligation once key
| Uncovered remainder | posts to `accounts_payable` through `postUncoveredObligation` (counted in NAV obligations), so cash clamping does not erase the loss
| Ledger/NAV | losses debit / cash credit; payable for the remainder
| Invariant | ledger agreement, scheduled-item checks
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass (event notices); Settled pass (once-keyed); Repeatable pass.
