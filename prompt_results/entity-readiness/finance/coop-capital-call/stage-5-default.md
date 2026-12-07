# Stage 5 — Default

**Stage verdict: partially functional.**

`applyCoopCallDefault` writes equity down once, adds a debt key and docks standing once per call id. The debt key is not a ledger liability or NAV input and has no repayment path.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | No direct tool; reached through `settleOverdueCoopCalls` in Night (`coop-system.ts:283-299`, `lending-night.ts:130`). |
| Reachable | Call with deferrals `> 3` (`coop-system.ts:291`). |
| Executed | `applyCoopCallDefault` (`coop-system.ts:195-275`). |
| Effective | Default key `coop_call_default:<year>:<id>` guards once (`:203-209`); write-down `min(ledger coop_equity, 5% of equity)` (`:210-217`, `COOP_CALL_DEFAULT_EQUITY_PCT` from `coop.ts`); debt key accumulates `item.amountCents` (`:233-238`); equity reduced (`:246-248`). |
| Observable | `COOP_CALL_DEFAULT` notice (`coop-system.ts:251-261`); `coopDefaultExposure.debtCents` (`:311-336`, exposed at `registry/finance.ts:988-1004`). |
| Settled | Balanced `losses` debit / `coop_equity` credit (`coop-system.ts:218-232`). |
| Repeatable | Same item id defaults once; a repeated pass removes the item and returns. |

## Trace

- Standing: `adjustNeighbourStanding(..., -COOP_CALL_DEFAULT_STANDING_PENALTY)` and `adjustReputation(COUNTERPARTY.coopContract, -penalty)` (`coop-system.ts:263-274`).
- Debt key reader: only `coopDefaultExposure` and the finance status tool; no scoring or repayment caller (`grep` for `coop_call_default_cents`).
- Ledger/NAV: write-down hits equity and losses; the recoverable debt is outside the ledger and NAV.

## Assessment

The write-down is bounded and once-only. The unscored, unpayable debt marker is COOP-04 (Medium).
