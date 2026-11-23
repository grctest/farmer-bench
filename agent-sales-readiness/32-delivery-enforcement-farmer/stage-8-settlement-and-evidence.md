# Stage 8 — Settlement and evidence (365-day year)

The final question is whether a fixed-seed 365-day year shows delivery-enforced value actually landing in cash, receivables, NAV or buyer standing, or whether the mechanic is cosmetic. The committed reference year is profitable on all three fixed seeds and its crop sale does settle cash, but it never enables enforcement — the driver's `scheduleHaul: true` is a no-op in the default path. No enforced-year artifact exists, and scoring has no NAV bucket or counterfactual that would make the delivery seam visible in the score.

## What works

- **A complete 365-day year settles real cash and is reproducible.** `docs/reference/scripted-year-baseline.json` records `days:365`, seeds 1/2/3 with `profitCents` 435,967 / 1,521,078 / 1,860,325, `profitable:true`, `harvestedCropLots:1`, and stable `finalHash` values. [[lat.md/validity-evidence#Baselines]]
- **The year's crop sale posts through the public dispatcher.** `src/farmbench/runner/scripted.ts:600-617` finds a sale lot and calls `sell_spot` with `lotId`, `crop`, `quantity`, `scheduleHaul:true`; the sale path reaches `sellSpotLot` and cash (Stage 5). The lifecycle driver does the same without `scheduleHaul` (`lifecycle-drivers.ts:1285-1301`).
- **The four-phase/365-day clock and tick systems are real.** 4 phases × 365 days advance through `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/engine/tick.ts#runTick` and `createMarketSystem` (`market-system.ts#createMarketSystem:102-...`), so any delivery state would be ticked and invariant-checked. [[lat.md/simulation#Phase clock]]
- **Scoring has settlement-risk machinery to extend.** `terminalNavAssessment` (`scoring.ts:875-898`) applies `deferredSaleClawbackCents` at `DEFERRED_SALE_SETTLEMENT_RISK_PCT=0.2` (`:801,807-818`), so a deferred delivery receivable could in principle be written down in NAV. [[lat.md/validity]]

## What is broken or missing for an AI agent

- **The reference year never exercises delivery enforcement.** No run config, CLI flag or driver sets `enforceDelivery`/`configId` containing `delivery`; `deliveryEnforcementEnabled` is false throughout `scripted.ts`, so every sale settles direct. The profitable baseline is evidence for direct spot sales, not for the enforced seam.
- **No enforced-year counterfactual artifact.** There is no committed seed-1 run with enforcement on, so there is no cash/receivable/NAV comparison proving the seam changes the score. [[lat.md/agent-readiness#Sales and valuation prompts]]
- **Delivery costs are not credited as value in NAV.** Haul freight (`logistics.ts:421-437`) and handling (`crop-haul.ts:31-42`) are pure cash debits; scoring collects no NAV bucket for delivery infrastructure or fulfilled contracts, so enforcement can only lower NAV relative to direct sale.
- **Buyer standing from delivery misses is isolated.** `applyDeliveryWindowMisses` writes `counterpartyStanding` (`market-system.ts:568-635`) but no scoring or pricing read consumes it for spot sales, so a full season of missed/punctual delivery leaves the enforced sale's score unchanged. [[lat.md/compliance-trade]]

## How to fix

- Add a `--delivery-enforcement` flag + seed-1 driver that books, hauls and settles through `sell_spot`/`settle_elevator`, and commit a second baseline (`docs/reference/delivery-enforced-year-baseline.json`) with cash, receivables, NAV and standing deltas versus the direct baseline.
- Extend `scripts/check-reference-year.ts` and the V-gates to verify both bases, and add a `delivery_fulfilment` NAV bucket or a standing-linked price premium so fulfilment has positive score value.
- Route `counterpartyStanding` into `counterpartySalePriceCents` (or scoring) so a season of on-time delivery measurably changes quotes/NAV, then assert a counterfactual where enforced delivery beats or matches direct on seed 1. [[lat.md/validity#Publication gates]]

## Evidence

Committed artifact `docs/reference/scripted-year-baseline.json` (seeds 1/2/3 profit 435,967 / 1,521,078 / 1,860,325, `profitable:true`, one harvested lot); source `scripted.ts:600-617`, `lifecycle-drivers.ts:1285-1301`, `scoring.ts:801-818,875-898`, `market-system.ts#createMarketSystem:102-...`, `market-system.ts:568-635`, `logistics.ts:421-437`, `crop-haul.ts:31-42`. Seed-1 probe confirms the default run's `enforceDefault=false`, so the baseline is a direct-settlement result. Runtime caveat: Info F-07 (intermittent EIO); probe executed successfully here.
