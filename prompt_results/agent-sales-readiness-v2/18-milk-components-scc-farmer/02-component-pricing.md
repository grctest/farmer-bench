# 02 — Component pricing (`milkComponentPricing`)

**Question:** trace `milkComponentPricing`; do butterfat and protein units actually change the payable amount?

## Verdict

**Works — components are priced and the resulting multiplier is applied to settled cash/ledger value.**

## Live-caller chain (`source-verified`)

- `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` (line 1332) → `#milkSettlementMultiplier` (line 1140) → `src/farmbench/engine/calibrated-livestock.ts#proteinPriceAdjustmentCentsPerCwt` + `#butterfatPriceAdjustmentCentsPerCwt` + `#sccPriceAdjustmentCentsPerCwt` (line 411).
- Called live from:
  - `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (line 1749) — freezes `netPriceMultiplier`, `milkFatPct`, `milkProteinPct`, `scc`, `grade` onto the minted milk lot;
  - `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (line 1317) — when no settled lot exists (herd-derived fallback), rejected if the screen is positive;
  - `src/farmbench/engine/dairy-operations.ts#milkGrade` (line 688) and `#dumpedMilkLossCents` (line 1310).
- Sale settlement: `sellLivestockProduct` takes `settledMilkPricingFromLots(lots, quantity)` → `milkPricing.netMultiplier` → `milkNetMultiplierApplied = min(netMultiplier, milkPayableCeiling(outlet))` → `milkSettlementValueCents(baseRevenueCents, milkNetMultiplierApplied)` (lines ~1369–1385), then spoilage/dump shares.
- `lat.md/livestock.md#Dairy and processing` and `lat.md/enterprise-economics.md#Chains and sale paths` document this component pricing; `CALIBRATED_DAIRY` in `calibrated-livestock.ts` holds the base and adjustment values (protein base 3.1%, butterfat base 3.8%, Class III midpoint 1,850 c/cwt).

## Probe evidence (`runtime-probed`, seed 1)

- Pure (`milkComponentPricing`):
  - reference (fat 3.8, protein 3.1, scc 100): componentMultiplier **1.0**, sccDiscount 1.022, net **1.022**
  - low (fat 2.9, protein 2.8, scc 100): componentMultiplier **0.847**, net **0.865**
  - high (fat 4.5, protein 3.6, scc 100): componentMultiplier **1.15**, net **1.175**
- Live collect (`manage_livestock action=collect`): herd fat 3.47 / protein 2.98 / scc 100 → lot shows `componentMultiplier: 0.943`, `sccDiscount: 1.022`, `netPriceMultiplier: 0.963`, `milkGrade: "standard"`.
- Live sale of that 500 lb lot: `revenueCents: 9542` (500 × 19 c/lb base, then welfare and net multipliers), `priceCentsPerUnit: 19`.

## What is broken or missing

- The payable amount is **not** computed from the live herd at sale time — it uses the multiplier frozen on the lot at collect. That is intentional (`settledMilkPricingFromLots`, "lot truth wins", survival of the last herd), but it means a herd SCC/component change after collection does not reprice held milk; an agent must re-collect to reprice.
- The lot's `componentMultiplier`/`sccDiscount` are reported as `1` on the settled path (`milkPricing = { componentMultiplier: 1, sccDiscount: 1, netMultiplier: settled.netMultiplier }`), so the sale readout cannot explain which component drove the price. Fix: carry the frozen `componentMultiplier` and `sccDiscount` on the lot and echo them at sale.
- No defect in the arithmetic: butterfat and protein units demonstrably change the payable amount.

## Fixes

- Persist `componentMultiplier`/`sccDiscount` alongside `netPriceMultiplier` on the milk lot (`registry-livestock.ts#collectLivestock` lot write) and echo them from `sellLivestockProduct` instead of hard-coding 1.

