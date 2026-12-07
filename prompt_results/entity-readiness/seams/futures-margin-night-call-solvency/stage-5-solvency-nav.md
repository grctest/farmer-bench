# Stage 5 - Solvency and NAV

Verdict: **partially functional**.

The margin asset is counted once in `computeNav` at par, and an unmet call
reaches cash and payables without minting cash. The `margin` bucket mixes
option margin with futures margin, and the call deadline crosses the year
boundary badly.

## Evidence matrix

| Item | Value |
| --- | --- |
| Margin asset source | `futuresMarginAssetCents` `src/farmbench/engine/market-system.ts:1349` = `accountBalanceCents(ledger,'margin')` |
| NAV consumer | `computeNav` `src/farmbench/engine/scoring.ts:611`, bucket at `:643`, applied at `:695`, summed once at `:717` |
| Forced-basis haircut | `FORCED_LIQUIDATION_HAIRCUTS.margin = 1` (`scoring.ts:813`, `:841`) |
| Unmet-call posting | `futuresSettlementEntries` `market-system.ts:1060-1102`: cash back capped at `max(0, margin+pnl)`; loss to `marketing`; unpaid remainder to `accounts_payable` |
| Liabilities in NAV | `outstandingObligationsCents(state)` fed into `obligations` (`scoring.ts:624-625`, `:721-722`) |
| Invariant | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` via `invariants-advanced-systems.ts:604` validates position margin |
| Evidence class | source-verified |

## Trace

1. The ledger `margin` account is an asset; `computeNav` adds it once as
   `margin` (`scoring.ts:611`, `:717`). Because the same account also holds
   short-option margin (`financial-lifecycle.ts:112-193`), the bucket is
   futures-labelled but not futures-only (FMN-03). It is still counted once.
2. On liquidation the balanced entries release exactly `position.marginCents`
   from `margin`, return available cash, and book the uncovered loss as
   `accounts_payable` (`market-system.ts:1064-1099`). Payables flow into NAV
   through obligations, so a loss reduces NAV and never creates cash.
3. Cash updates come from the ledger balance, not an increment
   (`market-system.ts:1290-1293`), so the posting and the cash field agree.
4. Year-boundary durability of the *call state* is the weak point (FMN-01);
   the settlement posting itself has no year-stamped dedupe key but removes the
   position, which is the dedupe.
