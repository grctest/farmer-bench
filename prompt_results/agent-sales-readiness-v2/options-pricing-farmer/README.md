# Options-pricing farmer

Lens: flat catalog premium versus intrinsic plus square-root time value, marks, and short-option margin calls.

- **Overall verdict: Partially functional**
- **Technical support result: Partially functional.** Premium is intrinsic plus a sqrt-of-time term (not a flat catalog number), Night marks are live-close derived, and short margin calls post real cash. The named suspect seam is **stale**. Short-option risk management is incomplete: margin ignores the option's mark/liability (especially puts), there is no forced liquidation, and a settlement loss can overdraw cash with no payable fallback.
- **Economic result: Unsound for short options.** A deep in-the-money short put can accrue almost no margin while carrying a large settlement liability (source-verified; not runtime-probed).

Enhancement pass: original verdict **Partially functional -> enhanced verdict Partially functional** (unchanged). Counts: 8 confirmed, 0 corrected, 0 invalidated, 2 new findings (see [findings-and-fixes.md](findings-and-fixes.md)).

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime behaviour is **not re-probed**.

## Stage documents

| Stage | Document | Short verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Contracts, strikes, expiries exposed |
| 2 Premium | [stage-2-premium.md](stage-2-premium.md) | Intrinsic + time value, floored |
| 3 Time value | [stage-3-time-value.md](stage-3-time-value.md) | Real sqrt-of-time factor |
| 4 Marking | [stage-4-marking.md](stage-4-marking.md) | Live close each Night |
| 5 Margin call | [stage-5-margin-call.md](stage-5-margin-call.md) | Cash debit real; risk model incomplete |
| 6 Tool route | [stage-6-tool-route.md](stage-6-tool-route.md) | Exposed and state-mutating |
| 7 Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Engine quote wins; ignored args echoed |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | 365-day outcome not verifiable |

## Other files

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Primary source anchors

- `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit`, `#optionTimeValueCents`, `#optionMarkValueCents`, `#optionMarginCallCents`, `#settleOptionPosition`
- `src/farmbench/tools/registry/advanced-systems.ts#open_option`, `#settle_option`
- `src/farmbench/engine/market-system.ts` (option mark and margin-call Night passes)
- `src/farmbench/engine/financial-lifecycle.ts` (auto-settlement and second margin pass)
