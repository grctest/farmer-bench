# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- Cash lands through `sellSpotLot` → `postLedgerEntry` (`cash` / `crop_sales`, `storage` for drying), and `settle_elevator` rewrites `finance.cashCents` from the posted ledger.
- Receivables are reachable only on the deferred-pay forward path (`sellSpotLot(..., settlementAccount: 'receivables')`, `marketing-contracts.ts` L1291); elevator settlement is cash.
- NAV moves through the inventory removal and cash posting; buyer standing moves through `recordBuyerSale` → `recordSaleReputation` (`engine/buyer-standing.ts` L243–253), which `settle_elevator` calls (L1964).
- The mechanic is not notice-only: the ticket net is reconciled against posted cash or the call fails (stage 6).

## Committed fixed-seed evidence

`docs/reference/scripted-year-baseline.json` (the committed economic anchor, checked by `reference:check`):

- **Full 365-day attempts, seeds 1/2/3:** all `completed`, and **`harvestedCropLots: 0` on every seed** (profit −23,045,970 / −27,508,202 / −16,597,981 c). The scripted driver's own completion guard tolerates a weather-killed or stalled crop (`src/farmbench/runner/scripted.ts` L571–595), so the reference year never brings a grown grain lot to the elevator.
- **`grade_moisture_settlement`, seed 1:** a *synthetic* 100 bu corn lot (US No. 2, 16%, 50,000 c value, `storageStructureId: 'elevator'`, injected by `scripted.ts#grainLotState` L665–682) settled via `settle_elevator` → `OK`, cash flow `43,691 c`, terminal NAV 35,154,242 vs opening 35,160,538 (−6,296 c).
- **`pulse_grain_sale`, seed 1:** `sell_spot` → `OK`, cash flow `46,000 c`.

So the moisture-settlement mechanic is proven to move real cash on a fixed seed, but only from an injected lot in a one-step scenario. There is **no committed 365-day artifact showing a harvested wet lot dried or settled**.

## Verdict

**Not cosmetic, but end-to-end season evidence is missing.** Money and standing move on both the dry and wet routes (my seed-1 probes in stage 7 post +337,663 c wet and +367,226 c dry-then-settle). What is unproven in the committed record is the full loop: plant → grow → harvest wet → decide dry-or-wet → haul → settle, across a 365-day season. The reference year harvests zero crop lots on all three seeds.

## Fix

- Add one deterministic scripted scenario (or a scripted-year improvement) that plants, harvests and settles a wet grain lot, and commit its hash/cash to `docs/reference/scripted-year-baseline.json`. The existing `grade_moisture_settlement` scenario should be extended to also run the dry route on a clone and publish both net figures.
- Add the ticket-vs-cash reconciliation figure to the artifact so a regression in `SETTLEMENT_RECONCILIATION_FAILED` is visible.
- Investigate why the scripted 365-day year yields zero crop lots; if the crop is weather-killed, that is itself a reachability fact an agent needs.

## Evidence

Source-verified: `engine/markets.ts#sellSpotLot`; `tools/registry/logistics.ts` (`settle_elevator`); `engine/buyer-standing.ts#recordBuyerSale`.
Committed-artifact: `docs/reference/scripted-year-baseline.json` (`attempts`, `mechanicScenarios`, `mechanicBands`); `lat.md/validity-evidence.md#Baselines` (all three seeds unprofitable).
Runtime-probed: seed-1 wet and dry settlement probes (stage 7).
