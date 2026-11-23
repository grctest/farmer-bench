# Stage 3 — Premium helper

The suspected dead seam is live: `welfarePremiumMultiplier` has two production callers and its output is multiplied into catalog-derived revenue that is posted to cash or to a processor receivable. A score of exactly 65 earns no premium; the band ramps linearly to the 8% cap at 100. The premium is real money, but it exists only on the `sell_product` and `send_to_processing` paths — other livestock sale channels ignore it entirely.

## What works

- `welfarePremiumMultiplier(score)` (`src/farmbench/engine/livestock-welfare.ts:63-79`) clamps the score and returns `1 + ((score-65)/35) * WELFARE_MAX_PREMIUM` above 65, with `WELFARE_PREMIUM_FLOOR = 65` and `WELFARE_MAX_PREMIUM = 0.08` at `:21,24`; the result is rounded to 3 decimals. `herdWelfare` exposes the same number as `premiumMultiplier` (`:157`). [[lat.md/livestock-systems#Welfare and husbandry]]
- Live caller 1: `sellLivestockProduct` imports it (`src/farmbench/tools/livestock/registry-livestock-sales.ts:44-47`), computes the head-weighted score for the product's species via `speciesIdsForLivestockProduct` (`:85-98,361-453`) and multiplies `welfareMultiplier` into `baseRevenueCents` alongside the catalog price, certification premium, honey/grade and shell multipliers (`:551-557`). The result is posted as a `cash` debit and `livestock_sales` credit (`:643-671`) and echoed in the tool data as `welfareScore`/`welfareMultiplier` (`:713`).
- Live caller 2: `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1361`) computes `welfare = herdWelfare(state, herd)` and `welfareMultiplier = welfarePremiumMultiplier(welfare.score) * transportMultiplier` (`:1521-1523`), applies it to the catalog-derived per-head payout (`:1461-1498,1524-1526`), and returns both numbers in `data` (`:1597-1601`).
- Both tools are registered in the canonical registry (`src/farmbench/tools/registry.ts:109-186`, `markets.ts` at `:143`, `livestockToolEntries` at `:172`) and are livestock-gated via `LIVESTOCK_ONLY_TOOLS` (`registry.ts:461-471`), so an agent that owns a herd can call them through the dispatcher. [[lat.md/tool-catalog#Field and animals]]
- The chain reaches a full-year artifact: `src/farmbench/runner/scripted.ts:618-630` sells collected eggs with `sell_product`, and `docs/reference/scripted-year-baseline.json:16-45` records three completed, profitable seeds. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **Premium is channel-dependent.** `manage_livestock action=sell` prices cull stock with `transportWelfare(...).payoutMultiplier` only (`src/farmbench/tools/livestock/registry-livestock.ts:1348-1360`), and the auction path in `manageLivestockDepth` uses `auctionSale` with transport multiplier only (`src/farmbench/tools/livestock/registry-livestock-depth.ts:278-341`). Neither calls `welfarePremiumMultiplier`, so the same animal sold through those channels forfeits the >65 premium.
- **No herd means no premium.** `welfareScore === null ? 1 : ...` (`registry-livestock-sales.ts:452-453`): a saleable inventory lot with no matching live herd (e.g. a finished-good or carried-over meat lot) gets multiplier 1 even if its origin herd had a high score. The mapping is a hard-coded switch (`registry-livestock-sales.ts:61-83`).
- **The 65 boundary is a cliff of zero.** At exactly 65 the premium is 1.0 (`:71-78`); an agent that reads only the `good` band cannot know whether it has crossed into paid territory because the observation shows neither the score nor the threshold (Stage 1). [[lat.md/livestock-systems#Welfare and husbandry]]
- **Attribution is not published.** `sellLivestockProduct` returns `welfareMultiplier` in tool data (`registry-livestock-sales.ts:713`) but no tool or artifact records the welfare-attributed cents; the baseline JSON has `profitCents` and `harvestedCropLots` only (`docs/reference/scripted-year-baseline.json:14-45`).

## How to fix

- Call a single shared `welfareAdjustedPrice` helper from all four sale paths: `sellLivestockProduct`, `send_to_processing`, the cull `sell` action and `manageLivestockDepth` auction settlement, so the same >65 premium is recognised regardless of channel.
- Persist `sourceHerdId` on graded livestock lots and have `speciesIdsForLivestockProduct` fall back to it, so a processed lot retains its premium after the herd is gone.
- Emit `welfarePremiumCents = round(revenue * (multiplier - 1) / multiplier)` in sale result data and add it to `scripted.ts`'s result payload plus `docs/reference/scripted-year-baseline.json`, enabling a counterfactual premium-vs-control assertion.
- Include `WELFARE_PREMIUM_FLOOR`, `WELFARE_MAX_PREMIUM` and the current `premiumMultiplier` in `Observation.welfare` (Stage 1 fix) so the agent can plan against the exact curve.

## Evidence

Source-verified: `livestock-welfare.ts:21,24,63-79,157`; `registry-livestock-sales.ts:44-47,61-98,361-453,551-557,643-671,713`; `markets.ts:1361,1461-1498,1521-1526,1597-1601`; `registry.ts:109-186,461-471`; `registry-livestock.ts:1348-1360`; `registry-livestock-depth.ts:278-341`; `scripted.ts:618-630`; `docs/reference/scripted-year-baseline.json:14-45`. Runtime probe unavailable (folder README F-11).
