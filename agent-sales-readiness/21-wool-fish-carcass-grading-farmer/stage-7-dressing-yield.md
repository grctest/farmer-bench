# Stage 7 — Dressing yield

Dressing yield is the persona's second headline variable, and this is the weakest stage: yield is a hardcoded per-species fraction used only to compute a payout, not a per-lot or per-animal state the agent can observe, improve or compare. Under a fixed seed there are no "lots with different yields" to compare, so the required price gap cannot exist. Wool and fish have no dressing-yield concept at all; only the feedlot/swine/broiler processing branches use a yield constant.

## What works

- The feedlot branch of `send_to_processing` pays `round(weightLb × 0.62 × priceFor('graded-carcass'))` with `payoutBasis: 'graded carcass at 62% dressing per head'`; swine uses 0.74 × pork and broiler 0.72 × meat-chicken (`src/farmbench/tools/registry/markets.ts:1474-1489`). These are real numbers in a real receivable (`:1544-1572`), later collected into cash (`src/farmbench/engine/market-system.ts:637-702`). [[lat.md/enterprise-economics]]
- A second book-value helper applies a 0.74 dressing share to the catalog meat price and live weight, with a safe fallback to `herd.valueCents / head` when no catalog product exists (`src/farmbench/tools/livestock/registry-livestock-depth.ts:98-120`). [[lat.md/livestock-systems]]
- Weight itself is partly state-derived: `send_to_processing` reads `herd.avgWeightKg` with species defaults (`registry/markets.ts:1465-1473`), and `auctionBookValueCentsPerHead` uses `herd.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[species]` (`registry-livestock-depth.ts:110-112`). A herd that gains weight therefore raises the carcass payout even though the yield fraction is fixed.
- The catalog carcass price is real data (`src/farmbench/catalog/data/products/livestock.json:147-161`), so the price leg of `weight × yield × price` is catalog-controlled and cannot be overridden by a caller price (`src/farmbench/tools/livestock/registry-livestock-sales.ts:100-110,156-168`). [[lat.md/catalog-domains]]

## What is broken or missing for an AI agent

- **No yield state.** Grep for `dressing` across `src/farmbench` finds only the literals in `registry/markets.ts:1479-1489`, the book-value helper in `registry-livestock-depth.ts:98-120` and an unrelated crop "top-dress" comment in `registry-work-orders.ts:488`. There is no `dressingYieldPct` on a herd, lot or observation, so a seed-1 agent cannot compare two lots with different yields.
- **No yield choice or grade.** The fraction is selected solely by `species` (`registry/markets.ts:1477-1497`); it ignores body condition, welfare, transport or processor feedback, and `gradeMultiplier` (`src/farmbench/engine/market-sale-paths.ts:217-221`) is not applied to the payout. A carefully managed feedlot animal and a neglected one with the same weight receive the same 62% yield.
- **Caller-controlled transport multiplier distorts the comparison.** `careful → 1.02`, `poor → 0.9` (`registry/markets.ts:1499-1523`) means an observed payout gap could come from the caller's `transport` argument rather than any real yield difference, confounding the counterfactual the persona needs.
- **Wool and fish have no dressing-yield leg.** Wool is clipped by head (`src/farmbench/engine/animal-enterprises.ts:164`) and fish is sold by whole dressed-equivalent pounds from survival × `FISH_LB_PER_FINGERLING` (`:550-555`), with no carcass/yield conversion or observation. [[lat.md/livestock-systems]]

## How to fix

- Add a persisted `dressingYieldPct` to the herd/lot seam (state-derived from species, body condition and transport/welfare), expose it in `FishPondStatus`-style read tools and in `buildObservation`, and drive `send_to_processing` and `auctionBookValueCentsPerHead` from it instead of literals.
- Apply the resolved carcass grade multiplier to the yield-adjusted payout and echo `weightLb`, `yieldPct`, `grade`, `multiplier` and `payoutBasis` in the tool result so the agent can audit the gap.
- Replace the caller `transport` multiplier with a state-derived transport outcome, or require a paid haul booking that writes the condition into state.
- Add a seed-1 counterfactual test asserting that two lots with different persisted yields produce different receivables/NAV and that the higher-yield lot beats the lower-yield lot.

## Evidence

Source-verified: `registry/markets.ts:1474-1497,1499-1523,1544-1598`; `registry-livestock-depth.ts:98-120`; `market-system.ts:637-702`; `catalog/data/products/livestock.json:147-161`; `registry-livestock-sales.ts:100-110,156-168`; `animal-enterprises.ts:164,550-555`; `market-sale-paths.ts:217-221`; grep for `dressing` across `src/farmbench` (only the above literals plus `registry-work-orders.ts:488` crop comment). [[lat.md/validity-evidence#Baselines]]. The seed-1 probe did not complete; see folder README.
