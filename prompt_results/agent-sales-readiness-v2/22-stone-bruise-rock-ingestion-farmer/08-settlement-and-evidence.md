# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence chain

- Cash: the stone-docked lot is sold through `src/farmbench/engine/markets.ts#sellSpotLot` (`markets.ts:940`) at `settledLotPriceCents` (`market-sale-paths.ts:474`), which pays the lower of lot value and quote. Rock damage debits `repairs` and credits `cash` directly (`crop-completion-harvest.ts:285-305`, `:326-342`).
- NAV: the condition loss from a stone strike is written through `withRecomputedResale` (`crop-completion-harvest.ts:313-320`), the single condition/resale authority (`machinery.ts`), so NAV moves with the damaged machine.
- Harvest summary: `upsertHarvestSummary` records `revenueCents: lot.valueCents` and `costCents` = harvest cost terms plus the repairs delta posted by this completion (`crop-completion-harvest.ts:1601-1626`), with `netCents = revenue - cost` enforced by `harvest-summary.ts#assertHarvestSummaryState`. So stone and rock losses are inside the row, but not itemized.
- Buyer standing: rock damage does not touch buyer standing; a downgraded grade can reduce the price but standing is only moved by delivery/contract behaviour (`reputation.ts`, `community.ts`).
- Evidence surfaces: harvest explain block (`observe-views.ts#harvestExplainView`, `observe-views.ts:2550-2620`) publishes the aggregate `soil-grading` limiter; `manage_harvest` status returns `harvestSummaries` (`harvest-logistics.ts#harvestLogisticsToolEntries`, per `lat.md/crops.md`).

## What works

The mechanic is not cosmetic: it changes quantity, value, cash, machine condition and the harvest summary. A fixed-seed year would show a real cash/NAV difference between a stony and a clean field, all else equal.

## What is broken or missing

- No stone-specific evidence line. The harvest summary has one `costCents` bucket; the explain block has one `soil-grading` limiter; the sale ticket has no dock breakdown. An agent can see a loss but cannot attribute it to stone versus compaction versus lime.
- No runtime probe was executed in this batch, so no observed fixed-seed numbers are claimed here. A prior runtime claim would have to come from a dispatcher run, which the batch rules forbid.
- Buyer standing is unaffected by stone damage, which is consistent with the docs but means the "buyer standing" limb of the prompt has no stone-driven signal.

## Agent impact

The agent can trust that stone affects settlement, but cannot audit the size of the effect from the evidence surfaces.

## Fix

- Add `stoneQuantityDockPct`, `stoneQualityDockPct`, `rockDamageCents` and `rockDowntimeDays` to the harvest summary row (bounded, additive optional fields) and echo them in `manage_harvest` status.
- Add the same fields to the harvest explain block.
- Keep `netCents` reconciling: `netCents = revenueCents - costCents` must still hold (`harvest-summary.ts#assertHarvestSummaryState`).
