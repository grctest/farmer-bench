# Stage 6 - Price and terms: do complaints change prices, contracts or access?

## What works (source-verified)

- Neighbour buy/sell prices are repriced by standing in the community tool
  (`neighbourPriceCents` -> `communityStandingMultiplier`/`communityTermsMultiplier`).
- Standing is a NAV component (Stage 4), and the drift complaint chain persists
  drift -> complaint -> standing -> terms multiplier in one record
  (`DriftComplaintChain`, `recordDriftComplaintAtMagnitude`).
- The reputation graph records each applied standing delta with a reason, and buyer standing
  (processor, elevator, input supplier, regulator, landlord) is a separate priced system that
  folds the regulator compliance factor into buyer multipliers
  (`src/farmbench/engine/reputation.ts`, `src/farmbench/engine/buyer-standing.ts`).

## What is broken or missing

- **No contract or access path reads neighbour standing.** Forward contracts and their shortfall
  penalties use buyer standing (`marketing-contracts.ts`), not neighbour standing; no tool gates a
  neighbour trade, lease or service on standing beyond the price multiplier.
- The spray bill standing multiplier is advisory only (Stage 4), so a spray-heavy farm's standing
  never changes its spray cost.
- The terms multiplier is narrow (0.95-1.05), so even a hostile neighbour barely changes prices.
- The drift chain's `termsMultiplier` is returned in data but no settlement consumer is visible in
  source.

## How to fix

1. Feed the drift chain's terms multiplier into a settled spray or custom-work quote.
2. Gate at least one access decision (custom work, neighbour trade quantity, lease renewal) on
   standing band.
3. Widen the multiplier range and publish the exact formula in the tool output.
