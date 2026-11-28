# Stage 4 — Milk grade

Design intent: grade must change price or acceptance at settlement.

Current source: `milkGrade` (`engine/dairy-operations.ts:432-455`) computes its label from `milkComponentPricing`, i.e. the same `netMultiplier` already applied to cash. The sale path attaches `.grade` only for display (`registry-livestock-sales.ts:965-972`); there is no second grade factor in `baseRevenueCents` (`:975-982`) or `revenueCents` (`:986-990`).

Verdict: **works but mislabelled (F18-01, Medium).** Grade affects acceptance/display, not a separate price. Fix: document that `netMultiplier` is the single charge and never apply a grade factor twice; publish `netMultiplier` in the sale result. [source-verified]
