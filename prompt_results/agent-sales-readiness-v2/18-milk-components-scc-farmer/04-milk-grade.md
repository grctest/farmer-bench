# Stage 4 — Milk grade

**Question:** check `milkGrade` and `milkSettlementMultiplier`; are grades applied
at settlement?

## What the source shows

- `src/farmbench/engine/dairy-operations.ts#milkGrade` classifies the lot as
  `premium`/`standard`/`utility` from `milkComponentPricing` and reasons (fat or
  protein below reference, elevated SCC). Its own docstring is explicit: "Pure
  labeling over the priced multiplier — no second discount is applied."
- `#milkSettlementMultiplier` is the priced authority and is called by
  `milkComponentPricing`, `milkGrade` and the collection/sale paths.
- The grade string is stored on the milk lot and used by
  `settledMilkPricingFromLots` to report the worst grade in the sale result.

## Verdict

**Works with a label-only grade (F1, Low).** The grade does not itself change
price; the multiplier it summarizes does. That is documented and not a double
discount, but an agent reading `grade` alone should not expect a second price
step.

## Evidence

Source-verified: `engine/dairy-operations.ts#milkGrade`,
`#milkSettlementMultiplier`.
