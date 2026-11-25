# Stage 4 — Condition baseline

`fullConditionValueCents` is a stable, stamped basis: wear and repair recompute resale from that basis in one canonical write, so hours accrual cannot drag the baseline down and low-condition repairs cannot compound NAV from an already-scaled resale value.

## What works

- `fullConditionValueCents` (`src/farmbench/engine/machinery.ts:256-263`) returns the stamped `machine.fullConditionValueCents`, falling back to `resaleValueCents × 100 / condition` only for legacy machines without the field.
- `resaleValueAtCondition` (`:266-278`) = `basis × clamp(condition,0,100)/100`, and `withRecomputedResale` (`:286-296`) is the single condition-write site used by `applyMachineWear` (`:175-198`), `repairMachine` (`:244-253`), machinery-system wear (`:1105-1106`) and shop jobs.
- Opening fleet stamps the basis (`src/farmbench/engine/scenario.ts:361-363`), as does used `buy_machine` (`tools/registry/machinery.ts:438-440`). `USED_MACHINE_CONDITION = 58` (`machinery.ts:316`) is applied once at arrival (`:434`).
- `auctionSettlement` uses the basis as hammer book (`machinery-auction.ts:179`), so condition is applied exactly once in the hammer.

## What is broken or missing for an AI agent

- **Fallback can still drift.** For a legacy machine without a stamped basis, `fullConditionValueCents` divides current resale by current condition; repeated condition writes keep the reconstructed basis numerically stable, but it is not a catalog-anchored value.
- **Basis is not observable in the main `Observation`.** `infrastructureView.machines` omits it (`observe-views.ts:1075-1084`); only `get_machinery_status`/`assetSales` expose it.
- **Two sale paths use different derived values**: `machineSaleQuoteCents` (condition once + hours/age/haircut) vs `auctionRealisedGrossCents` (condition once + hours/age/noise), so "full-condition value" does not imply a single realizable price.

## How to fix

- Stamp the basis for every machine at creation and assert it in `assertStateInvariants` so the fallback is unreachable in live runs.
- Expose `fullConditionValueCents` in `infrastructureView.machines` and echo the derived quote in both sale results.

## Evidence

Source-verified: `machinery.ts:256-296,175-198,244-253,316,1105-1106`; `scenario.ts:361-363`; `tools/registry/machinery.ts:434-445`; `machinery-auction.ts:179`; `observe-views.ts:1075-1084`. Runtime probe unavailable (F-08).
