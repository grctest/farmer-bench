# Options-pricing farmer - agent sales readiness audit

Lens: flat catalog premium versus intrinsic plus square-root time value, marks
and short-option margin calls. Fixed evidence setup: seed 1 (`--seed 1`),
current ruleset, standard opening scenario, horizon 365 days. Runtime is **not
re-probed**; every claim is source-verified.

## Overall verdict

**Functional.**

- Technical result: the live quote is not a flat catalog number.
  `open_option` supplies the engine underlying close and days remaining to
  `openOptionPosition` (`src/farmbench/tools/registry/advanced-systems.ts:930-1005`),
  which prices `intrinsic + sqrt(remaining/total) * premium * vol` through
  `quoteOptionPremiumCents` and `optionTimeValueCents`
  (`src/farmbench/engine/options.ts:66-122`, `:138-164`, `:298-352`). The
  catalog percentage is only the published floor
  (`options.ts:50-64`). Shorts post `strike * qty * margin_pct` margin
  (`options.ts:188-212`); Night marks the book and posts maintenance calls at
  20% (`src/farmbench/engine/market-system.ts:2089-2175`,
  `options.ts:371-404`); expiring positions auto-settle in the finance
  lifecycle (`src/farmbench/engine/financial-lifecycle.ts:55-140`); and
  `open_option`/`settle_option` post real cash with caller marks echoed
  (`advanced-systems.ts:845-1310`).
- Economic result: the named suspect seam is **not confirmed**. The residual
  gap is that a short-option margin call is auto-charged with no cure window
  or forced liquidation, so it can drive cash negative.

Counts: Critical 0, High 0, Medium 1, Low 2 (see
[findings-and-fixes.md](findings-and-fixes.md)).

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-premium.md](stage-2-premium.md)
- [stage-3-time-value.md](stage-3-time-value.md)
- [stage-4-marking.md](stage-4-marking.md)
- [stage-5-margin-call.md](stage-5-margin-call.md)
- [stage-6-tool-route.md](stage-6-tool-route.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
