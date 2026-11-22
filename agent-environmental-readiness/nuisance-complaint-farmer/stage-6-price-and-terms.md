# Stage 6 — Price and terms: do complaints change contracts, prices or access?

[[lat.md/compliance-trade]] describes priced penalties and [[lat.md/marketing-channels#Marketing channels#Direct channels]] describes standing-adjusted direct sales. The persona's stated edge is "price and term effects beyond spray drift", so this stage checks every sale, contract and access surface reachable from neighbour standing.

## What works

- **One standing-adjusted price exists.** `neighbourPriceCents` (`src/farmbench/tools/registry/community.ts:29-35`) multiplies a catalog product's `base_price.amount_cents` by `communityStandingMultiplier(standing)`. `trade_with_neighbour` (`:122-266`) uses it for both buy and sell, posts a balanced cash ledger entry (`:38-61`), mints or reduces a real inventory lot, and increments standing on success (`:194,253`).
- **Standing-positive actions cost real money.** `donate` debits cash/product and posts ledger entries (`src/farmbench/tools/registry/community.ts:408-452`); `share_equipment` debits or credits a custom-work fee (`:303-316`); these are genuine economic choices, not notices.
- **Reputation does price sales — but a different reputation.** `reputationPriceMultiplier`/`reputationTermsMultiplier` (`src/farmbench/engine/reputation.ts:61-69`) are applied in `src/farmbench/engine/market-sale-paths.ts:129` and `src/farmbench/engine/market-system.ts:831`. A sale to the elevator/processor/landlord therefore responds to *that* counterparty's score.

## What is broken or missing

- **Complaints never reach a market price.** No complaint path writes `COUNTERPARTY` scores or `marketSalePaths.counterpartyStanding`. The neighbour-keyed reputation written by `file_complaint`/`donate` (`neighbourReputationKey`, `src/farmbench/engine/community.ts:252-255`) is outside `COUNTERPARTY` (`src/farmbench/engine/reputation.ts:18-28`), so `sell_spot`, `settle_elevator`, forward contracts and direct channels all price it as neutral.
- **No contract or lease term changes.** `negotiate_lease` (`src/farmbench/tools/registry/community.ts:508-632`) consults `getCounterpartyReputation(state, 'landlord')` only; the discount is `min(5, (score-60)/5)` on landlord score, independent of the standing a nuisance complaint just docked. There is no access gate, insurance loading or input-credit term tied to standing.
- **The one price link is tiny and mis-signed.** A −12 standing moves `trade_with_neighbour` unit price by ~1.2%, and because the multiplier scales buys and sells identically, a complaint-hit neighbour becomes a cheaper input supplier. This is not a coherent community-relations penalty.
- **No priced remediation.** A farm that receives a `COMMUNITY_COMPLAINT` notice has no tool to apologize, mitigate odour/runoff/noise, repair a fence, or pay a fine; standing can only be rebuilt through generic `donate`/`share_equipment`/`trade` actions whose economics are unrelated to the complaint.
- **`communityStandingBand` is cosmetic.** Bands (`:62-69`) are surfaced only in `communityReport`; no term or price table keys off `ally`/`hostile`.
- **Uncalibrated mechanics.** The ±5% multiplier and the −12/−10 standing deltas have no published calibration band or counterfactual showing that a neighbourly operation out-earns a nuisance-creating one.

## Fix

1. Add a `communityTermsMultiplier` (clamped, published, e.g. 0.90–1.10) derived from `averageCommunityStanding`, and apply it as an explicit factor in `market-sale-paths.ts#applyCounterpartyTerms` (`src/farmbench/engine/market-sale-paths.ts:118-135`) and in the input quote path, with the multiplier and neighbour id echoed in sale/quote `data` so the agent sees why the price changed.
2. In `negotiate_lease`, blend `averageCommunityStanding(state)` with the landlord reputation score before computing `discountPct` (`src/farmbench/tools/registry/community.ts:543-545`); refuse renewal or apply a published premium at hostile standing.
3. Add `respond_to_complaint` that consumes a `NOTICE-COMPLAINT-*`, charges a kind-specific mitigation cost through `postLedgerEntry`, and restores a bounded amount of standing; give notices an `enablingTool` in `src/farmbench/engine/observe.ts#noticeEnablingTool`.
4. Correct the trade sign so lower standing never makes purchasing cheaper, and add a seed-1 counterfactual: identical farms, one with a filed/rolled complaint, must show lower sale revenue or higher input cost.

**Verdict for this stage:** no complaint changes a contract, lease, market price or access condition today; the sole price hook is a small, mis-signed neighbour-trade quote.
