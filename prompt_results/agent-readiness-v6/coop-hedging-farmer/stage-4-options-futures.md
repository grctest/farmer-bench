# Stage 4: Options and futures

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: catalog premiums/strikes, margin, engine marks, exercise/expiry, forced Night liquidation, balanced cash/NAV settlement.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `open_option` | `advanced-systems.ts:702` | source-verified | pass |
| Executed | option settlement | `settleOptionPosition` (`options.ts:392`), called `financial-lifecycle.ts:86` | source-verified | pass |
| Executed | lifecycle Night caller | `advanceFinancialLifecycles` (`financial-lifecycle.ts:59`) from `lifecycle-night.ts:39` | source-verified | pass |
| Effective | margin rate | `FUTURES_INITIAL_MARGIN_RATE = 0.08` (`markets.ts:126`) | source-verified | pass |
| Executed | futures settlement | `futuresSettlementEntries` (`market-system.ts:1060`) | source-verified | pass |
| Executed | margin deposit | `depositFuturesMargin` (`market-system.ts:1126`) | source-verified | pass |
| Effective | margin cure window | `FUTURES_MARGIN_CURE_DAYS = 3` (`market-system.ts:1122`) | source-verified | pass |
| Executed | forced liquidation | deadline check `market-system.ts:1243-1245` | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `open_option` and futures tools are registered in the advanced-systems/markets domains.
- **Registration/availability:** phase `*` for `open_option` (`advanced-systems.ts:705`).
- **Handler:** `settleOptionPosition` exercises when `shouldExerciseOption` (`options.ts:381`, `410`).
- **Engine mutation:** margin is debited from cash into `margin` (`market-system.ts:1155-1171`); a margin call sets a deadline only when equity is below the standing-aware floor (`market-system.ts:1172-1184`).
- **Scheduler/Night caller:** option expiry through `lifecycle-night.ts:39`; futures through `market-system.ts`.
- **Persisted state/invariants:** position margin and mark are persisted (`markets.ts:119`); `assertAdvancedSystemsState` checks advanced state.
- **Observation/alert:** below-maintenance positions get a notice with the cure deadline (`market-system.ts:1271`).
- **Ledger/NAV:** settlement entries balance cash/margin; unrealized P&L is settled once at close/expiry (`market-system.ts:1722`).
- **Source symbol:** `settleOptionPosition` (`options.ts:392`), `depositFuturesMargin` (`market-system.ts:1126`).
- **Evidence class:** source-verified.

## Result

Options expire/settle in Night, and futures margin calls are enforced with a real deadline and forced liquidation. No defect found in the traced scope. Not re-probed at runtime.
