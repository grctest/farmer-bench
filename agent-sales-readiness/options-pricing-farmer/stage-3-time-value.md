# Stage 3 — Time value

The persona expects the premium to include a genuine square-root-of-time component. A real `sqrt(remaining/total)` factor **does** exist in `optionTimeValueCents`, but it is used only inside the read-only `optionMarkValueCents` helper; it never reaches premium, settlement cash, margin calls or NAV. On its own the arithmetic is correct, but as a pricing mechanic it is inert: the time value the agent can observe (4¢/unit in the probe) is not the premium it paid (20¢/unit).

## What works

- `optionTimeValueCents` (`src/farmbench/engine/options.ts:137-170`) computes `totalDays` from open→expiry (`:152-156`), `remaining` from the current date (`:157-160`), and `timeShare = Math.sqrt(remaining / totalDays)` (`:161`). It is never negative after clamping, and it flips sign for shorts (`:162-169`). [[lat.md/enterprise-economics#Options and negotiation]]
- `optionMarkValueCents` (`:173-183`) adds intrinsic value and time value, so the observable mark genuinely decays toward expiry as `sqrt` time shrinks; the seed-1 probe returned `markValueCents: 4000` on day 1 for a 1,000-unit position with a 20¢ premium and `volatilityPct = 20`.
- `optionIntrinsicValueCents` (`:117-134`) does use the underlying price and applies long/short exposure signs, so the intrinsic half of the mark is market-linked even though the premium is not.

## What is broken or missing for an AI agent

- **F-01/F-03 — time value never prices anything.** Grep across `src/` and `tests/` shows `optionTimeValueCents` has **no caller outside `options.ts`**, where only `optionMarkValueCents:181` invokes it. `openOptionPosition` (`options.ts:67-114`) and `settleOptionPosition` (`:207-257`) never call it; the flat `optionPremiumCentsPerUnit` (`:28-37`) is the only premium source. A documented helper with a single read-only caller is not a live pricing mechanic.
- **The default volatility is an undocumented constant.** `volatilityPct = 20` (`options.ts:150`) makes opening time value exactly 20% of the flat premium (`sqrt(1) * 0.2`), an 80% gap between price paid and initial mark; neither the catalog nor any tool exposes or calibrates this parameter ([[lat.md/validity#Calibration and performance]]).
- **Time value is a signed quantity without a settlement use.** For a short the sign is negative (`:162`), but `settleOptionPosition` settles on intrinsic plus premium only (`:226-256`) and `optionMarginCallCents` (`:307-326`) uses price × quantity × maintenancePct — neither consumes the decaying time value. An agent cannot profit from theta decay because theta is never realized.
- **`structuredMarketingPayoffCents` is dead.** The companion structured-marketing valuation helper (`options.ts:329-341`) has no production caller; its only references are `tests/unit/engine/negotiation-options-marketing.test.ts:307-315`. [[lat.md/enterprise-economics#Options and negotiation]] names this family as the valuation path, but the engine never invokes it.

## How to fix

- Call the sqrt-time helper from a single `quoteOptionPremiumCents` used by `openOptionPosition`, `settleOptionPosition` and `get_options`, so the premium, the observable mark and the settlement all share one intrinsic-plus-time definition.
- Source `volatilityPct` from a catalog record (or a per-contract field validated in `OptionContractDefinitionSchema`, `src/farmbench/catalog/schemas.ts:936-953`) instead of a hidden default of 20; add a provisional/source-register entry alongside `options-average-premium-pct` (`src/farmbench/catalog/provisional.ts:386-393`).
- Either wire `structuredMarketingPayoffCents` into a structured-marketing settlement route or delete it so the published surface has one live valuation curve.

## Evidence

Seed-1 probe: premium 20¢/unit vs mark 4¢/unit on day 1; no time value in settlement cash. Source-verified caller trace: `options.ts:28-37,67-114,137-183,207-257,307-326,329-341`; only external callers of `optionMarkValueCents` are `advanced-systems.ts:148-153` and `tests/unit/engine/negotiation-options-marketing.test.ts:266`. Runtime probe succeeded (folder README, F-11).
