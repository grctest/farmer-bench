# 03 — Time value

## Question

Does `optionTimeValueCents` use a real square-root-of-time factor from days to expiry?

## Docs contract

- `lat.md/enterprise-economics.md#Options and negotiation` — option value splits into `optionIntrinsicValueCents` and `optionTimeValueCents`; `quoteOptionPremiumCents` adds intrinsic plus sqrt-of-time value; `optionMarkValueCents` marks the position against a live close each night.

## Source verify

- `src/farmbench/engine/options.ts#optionTimeValueCents` (lines 318-350):
  - `totalDays = max(1, (expiresYear - openedYear)*365 + expiresDay - openedDay)`
  - `remaining = max(0, (expiresYear - yearIndex)*365 + expiresDay - day)`
  - `timeShare = sqrt(remaining / totalDays)`
  - returns `round(premiumCentsPerUnit * quantity * timeShare * (volatilityPct/100) * sign)`, where `sign` is +1 long / -1 short.
  This is a real square-root-of-time factor that decays to zero at expiry.
- `src/farmbench/engine/options.ts#optionMarkValueCents` (lines 354-368) = `optionIntrinsicValueCents + optionTimeValueCents` (default volatility 20).
- `src/farmbench/engine/options.ts#quoteOptionPremiumCents` (lines 95-112) calls `optionTimeValueCents` on a synthetic position with `premiumCentsPerUnit: catalogFloor`, `openedDay: 1`, `expiresDay: 365`, at `day = 365 - daysRemaining`.
- Live callers for the mark path: `market-system.ts#optionMarkOf` → `markOptionsToMarket`; `observe-views.ts` option projection; `get_options`.

## Probe evidence (`seed: '1'`)

- Quoted time value at open: `OPEN_LONG` premium 63c/unit vs intrinsic 60c/unit → 3c/unit of time value (1c below the catalog floor's 16 × 0.2 × sqrt(264/364) ≈ 2.7 → 3).
- Marked time value at the same moment: `get_options` reports `markValueCents: 7260` for 100 units → intrinsic 6000 + time 1260 = 12.6c/unit. `OPEN_LONG.perUnitMarkAtOpen` = 72.6c/unit vs `premiumCentsPerUnit` = 63c/unit; `markVsPremiumCents` = 960.
- The mark decays with time: the 100-unit long moves from 7460 at `markDay: 1` (spot 462) to 8750 at `markDay: 5` (spot 475); the underlying move dominates but the sqrt(timeShare) falls from 1 at day 1 toward 0 at expiry.
- At expiry day 265 the mark on the short was `-4300` at spot 443 — exactly intrinsic (-43 × 100) with zero time value (remaining = 0).
- Deep-ITM helper probe (`seed: '1'`): long put strike 800, spot 460 → quote 345c/unit (340 intrinsic + 5 time), but mark `4090c` for 10 units (69c/unit "time"), confirming that the mark's time component scales with the full premium, including intrinsic.

## Verdict

**Works as a square-root-of-time curve, but the time value itself is mis-based.** `optionTimeValueCents` is a genuine sqrt(remaining/totalDays) implementation, non-negative, signed and quantity-scaled, and it reaches zero at expiry. However, the quote path bases time on the 16c catalog floor with a synthetic 364-day term, while the mark path bases it on the full 63c premium with the actual 264-day term. The result is an immediate positive unrealized P&L for long positions and an immediate liability for shorts (F-02).

## Fix

- F-02: introduce one time-value base per position (store the entry time value or the catalog floor on `OptionsPositionState`), decay it by `sqrt(remaining / listedTerm)` in both the quote and the mark, and make `quoteOptionPremiumCents` use the contract's actual listed term instead of a synthetic 365-day position. Add a regression test asserting the entry mark equals the entry premium (or that the two paths share the same base).
