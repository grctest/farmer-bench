# Stage 2 — Cull signals (fully functional)

Cull class and price derive from persisted weight, condition, lactation and SCC; caller-supplied prices/classes cannot upgrade a quote.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `cullQuoteForHerd` (`registry-livestock.ts:2028`) exported for callers |
| Reachable | Pass | source-verified | called from the cull handler (:2188) |
| Executed | Pass | source-verified | `defaultCullPriceCentsPerHead` (`livestock-breeding.ts:140`) from `avgWeightKg`/`conditionScore` or species defaults (:108) |
| Effective | Pass | source-verified | `cullPriceCurve({cullClass,basePriceCentsPerHead,monthsLate})` discounts aged/open/lame/spent-hen classes (`CULL_CLASS_DISCOUNT` :2069) |
| Observable | Pass | source-verified | quote fields returned |
| Settled | Pass | source-verified | quote-to-settlement uses the same cull value seam |
| Repeatable | Pass | source-verified | deterministic |

## Trace

`cullValueCents(weightKg, priceCentsPerKg, conditionScore)` = round(weight × price × (0.6 + (condition−1)/4 × 0.4)) (`livestock-breeding.ts:82`). `cullQuoteForHerd` passes only state fields into `defaultCullPriceCentsPerHead` and never reads a caller price or class; `cullClassForHerd` is state-derived. Caller-forged price labels are therefore rejected by construction.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| State-derived value | source-verified | `livestock-breeding.ts#cullValueCents` :82, `#defaultCullPriceCentsPerHead` :140 |
| No caller price leak | source-verified | `registry-livestock.ts#cullQuoteForHerd` :2038-2046 |

No finding at this stage. No runtime probe.
