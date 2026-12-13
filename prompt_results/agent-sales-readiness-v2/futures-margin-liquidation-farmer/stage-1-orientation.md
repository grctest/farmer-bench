# Stage 1 - Orientation

Can the agent see futures tools, margin balances and cash before opening a
position?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Open tool | `buy_futures` (M/A/E) with side, qty, delivery day | `src/farmbench/tools/registry/markets.ts:1113-1256` |
| Close tool | `close_position` (M/A/E) | `src/farmbench/tools/registry/markets.ts:1269-1354` |
| Margin deposit | `deposit_futures_margin` (`*`) to cure a call | `src/farmbench/tools/registry/markets.ts:1356-1385` |
| Positions readout | market state carries positions plus marks | `src/farmbench/engine/markets.ts:60-70`, `:97-125` |
| Cash | `state.finance.cashCents` / ledger balance | `src/farmbench/engine/input-market.ts:914-929` (ledger pattern) |
| Design intent | positions opened, marked and closed through the public surface | `lat.md/marketing-channels.md`, `lat.md/finance-night.md` |

## Trace

All three tools are registered in the markets domain; `buy_futures` and
`close_position` are restricted to M/A/E, while the margin deposit is allowed
in any phase so a call can be cured during the Night window. The agent can
read open positions (with `markCents`, `unrealizedCents`, margin call fields)
from the market state and cash from the finance/ledger view before deciding.

## What works

- Open/close/deposit routes are exposed and reachable.
- Margin-call state is visible on the position itself.

## What is missing

- No single readout joins margin balance, maintenance floor and cure deadline;
  the agent must recompute the floor itself (`nightlyPositionMarks` exists but
  is a report helper, not a tool).

## Fix

Expose `nightlyPositionMarks` rows through `get_market_prices` so the floor and
deadline are readable without re-deriving them.

## Evidence class

source-verified.
