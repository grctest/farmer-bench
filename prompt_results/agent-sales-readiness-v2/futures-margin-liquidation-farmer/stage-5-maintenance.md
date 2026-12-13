# Stage 5 - Maintenance

Does `enforceFuturesMaintenance` trigger a margin call and forced
`close_position` at the right threshold?

**Verdict: Functional, with a calibration caveat.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Published rate | `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06` | `src/farmbench/engine/markets.ts:127-134` |
| Floor | `round(notional * rate * standingFactor)` | `src/farmbench/engine/market-system.ts:1227-1248` |
| Standing key | `getReputationScore(state, COUNTERPARTY.processor)` | `src/farmbench/engine/market-system.ts:1240-1245`, `src/farmbench/engine/reputation.ts:18-38` |
| Call | notice + 3-night deadline when equity < floor | `src/farmbench/engine/market-system.ts:1249-1300`, `FUTURES_MARGIN_CURE_DAYS` at `:1250-1251` |
| Cure | `deposit_futures_margin` clears the call only when equity reaches the floor | `src/farmbench/engine/market-system.ts:1263-1354` |
| Liquidation | balanced settlement + removal + notice | `src/farmbench/engine/market-system.ts:1401-1456` |

## Trace

The threshold is equity (margin + unrealized at the live mark) against the
floor. A breach opens a call with a three-night cure window (tool
`deposit_futures_margin`), and a still-breached position after the deadline is
liquidated with a balanced posting. A partial deposit that does not reach the
floor does not restart the clock.

The calibration caveat: the floor is scaled by processor standing,
`1 + (50 - score)/500`. A good processor score (100) yields a 0.9 factor, i.e.
5.4% maintenance - below the published 6% baseline - while a poor score (0)
yields 6.6%. The comment claims the published percentage is the baseline and
that poor standing only widens it, but the code also tightens it. And the
counterparty is the processor (a livestock buyer), not an exchange/broker, so
unrelated processor reputation changes margin requirements.

## What works

- Real margin call with a deadline, enabling tool, cure check and forced
  liquidation.
- Liquidation posts balanced entries.

## What is broken

- Floor standing key and below-baseline tightening (FM-1, Medium).

## Fix

Use a dedicated exchange/broker counterparty key and clamp the standing factor
to `>= 1` so the published 6% is a true floor.

## Evidence class

source-verified.
