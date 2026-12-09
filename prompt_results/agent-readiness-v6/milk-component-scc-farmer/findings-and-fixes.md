# Findings and fixes - milk-component/SCC farmer

Ranked. None are runtime-probed.

## MC-05 - Cold-chain penalty is priced at sale time only; the lot carries no collection-time temperature

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (temperature read at lines 816-820, dump share applied at 1112-1130 and 1475-1476); `src/farmbench/tools/livestock/registry-livestock.ts` collection path (lines 1643-1665 gate, 1736-1750 books the lot at catalog value with no temperature stamp).
- Why: the collection gate checks the tank at milking time, but the lot does not persist that temperature. At sale the dump share is recomputed from the *current* head-weighted tank temperature. Milk collected during a warm excursion can therefore be sold at full value after the tank is cooled, and conversely a lot collected cold is penalized if the tank is warm later. The cold-chain breach is not attached to the milk it spoiled.
- Exact fix: stamp `collectedTankTempC` (and the applied dump share) on the milk `InventoryLotState` at collection, and at sale price the lot with the worse of the lot stamp and the current tank temperature (or with the lot stamp alone when present).
- Positive regression: collect at 8 C, cool to 3 C, sell -> the lot still shows the warm dump share and realizes the reduced value.
- Negative regression: collect at 3 C and sell at 3 C -> no dump share and full component/SCC value.
- Re-verified: `registry-livestock-sales.ts:819-820` (current tank authority), `:1121-1131` (dump share applied at sale), `:1148-1152` (spoilage share); `registry-livestock.ts:1647-1665` (collection gate), `:1736-1750` (ledger-neutral lot with no temperature stamp) (source-verified).
- Improved fix: also use the lot's persisted provenance for spoilage age. Lots already carry `origin.day`/`origin.yearIndex` (`registry-livestock.ts:1988-1992`), but sale computes `daysUncollected` from the newest milking (`lastMilkDay`/`lastMilkYear`, `registry-livestock-sales.ts:1132-1152`), so a herd milked daily keeps week-old stored milk at zero spoilage age. Stamp `collectedDayOrdinal` (or read `origin`) and compute both dump share and spoilage from the lot, not the herd. Regression: hold a lot 5 days while milking daily -> the lot spoils by its own age; fresh lot with warm tank -> still dumped by the tank gate.

## MC-03 - SCC thresholds are duplicated and the pricing rejection branch is unreachable

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/dairy-operations.ts#milkAndBlock`/`milkOutletBlock` (`sccLimit: 400` at `registry-livestock.ts:1663` and `registry-livestock-sales.ts:900`), `#milkSccDiscountFactor` (lines 1036-1043), `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY.sccRejectCellsPerMl` (750_000, line 226).
- Why: the gate dumps above 400 (thousand cells/ml = 400k cells/ml), while pricing only rejects at 750k cells/ml. The pricing `rejected` branch (`dairy-operations.ts:1130`) can never be reached through the gated path, and the two numbers can drift apart independently.
- Exact fix: import one shared SCC limit constant from `dairy-operations.ts` into both the gate and `sccPriceAdjustmentCentsPerCwt` call, or document explicitly that pricing's rejection is a defensive backstop.
- Positive regression: a herd at 450k is dumped by the gate and never reaches pricing.
- Negative regression: a herd at 300k is priced with the correct discount and is not dumped.
- Re-verified: `registry-livestock.ts:1663` and `registry-livestock-sales.ts:900` hardcode `sccLimit: 400`; `MILK_SCC_THRESHOLDS.limit = 400` already exists at `dairy-operations.ts:1029-1033`; rejection at `calibrated-livestock.ts:292-297` uses `sccRejectCellsPerMl: 750_000` (`:226`); `milkSettlementMultiplier` returns `rejected` at `dairy-operations.ts:1120-1131` (source-verified).
- Improved fix: do not add a new constant - import the existing `MILK_SCC_THRESHOLDS.limit` into both gate call sites and keep the calibrated 750k rejection only as the documented pricing backstop (it also covers a positive antibiotic screen, which is a live path). Regression: change the shared limit once -> both collect and sale gates move together; antibiotic-positive milk still rejects at pricing.

## MC-04 - Diagnostic `nextDueDay` is year-blind

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (line 257: `Math.min(365, (lastOrdinal + profile.intervalDays) % 365) || 365`).
- Why: the due ordinal is an absolute day count, but it is reduced modulo 365 and clamped, so a task due after the year boundary is reported on a day in the current year (e.g. day 400 -> 35). The agent can plan work on the wrong date.
- Exact fix: return `{ dueYearIndex, dueDay }` derived by division, as `scheduleSyncProtocol` does, instead of a single clamped day.
- Positive regression: a task last done on day 350 with a 60-day interval reports year+1 day 45.
- Negative regression: a task due within the same year reports the exact day.
- Re-verified: `herd-health-programme.ts:247-258` still computes `Math.min(365, (lastOrdinal + profile.intervalDays) % 365) || 365`; `scheduleSyncProtocol` exists at `advanced-reproduction.ts:158` (source-verified).

## New findings (enhancement pass)

## NEW-01 (High) - Milk sale prices and gates the whole shipment from the first settled lot

- Severity: **High** (economically exploitable / gate bypass).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/livestock/registry-livestock-sales.ts#settledMilkPricingFromLots` (`:309-335`, picks with `lots.find`), consumed at `:841-842` (gate SCC) and `:1047-1058` (net multiplier); lots minted per collection at `src/farmbench/tools/livestock/registry-livestock.ts:1947-1994`; sale quantity spans all lots (`registry-livestock-sales.ts:548-551`).
- Why: every collection appends a separate milk lot with its own `scc`, `grade` and `netPriceMultiplier`, but sale reads only the first matching lot and applies that SCC to the gate and that multiplier to the entire sold quantity. A small clean lot followed by a large discounted lot is gated and paid at the clean lot's multiplier (a mint); the reverse order under-pays. The per-lot truth persisted at collection is discarded.
- Exact fix: price the sold quantity per lot (consume lots in order and apply each lot's multiplier), or compute a quantity-weighted blended multiplier; gate on the worst lot's SCC rather than the first. Do not regress the alternate outlets - `milkOutletBlock` is shared by all six milk outlets, so the fix belongs in the lot-reading helper, not in one outlet.
- Positive regression: sell 10 lb at 0.95x and 100 lb at 0.6x -> receivable equals 10*0.95 + 100*0.6 priced units, not 110*0.95.
- Negative regression: a single-lot sale keeps the exact current multiplier and gate code; a high-SCC lot anywhere in the shipment still hits the SCC gate.

## NEW-02 (Low) - Bulk-tank occupancy counts kg raw-milk lots as pounds

- Severity: **Low** (unit drift / hidden state).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/dairy-operations.ts#bulkTankOccupancyLitres` (`:414-439`); kg lots minted at `src/farmbench/tools/livestock/registry-livestock.ts:1887-1892` (`Math.round(stockUnits / LB_PER_KG)`).
- Why: occupancy sums `lot.quantity` for every `productId === 'milk'` lot as if it were pounds, then converts to litres. A processing-ready kg lot is undercounted by the `LB_PER_KG` factor, so the `TANK_FULL` check in `registry-livestock.ts:1545-1565` can let the tank overfill.
- Exact fix: convert per lot by `lot.unit` (kg -> lb via `LB_PER_KG`, bunch/other units excluded) before summing.
- Positive regression: a 100 kg milk lot contributes the same litres as the equivalent 220.46 lb lot.
- Negative regression: an all-lb inventory keeps the current occupancy value unchanged.

## Enhancement pass summary

- MC-03 - Confirmed (Low); fix improved to reuse `MILK_SCC_THRESHOLDS.limit`.
- MC-04 - Confirmed (Low).
- MC-05 - Confirmed (Medium); fix extended to lot-age spoilage.
- NEW-01 - New (High).
- NEW-02 - New (Low).
- MC-01, MC-02 - Resolved items re-checked and still resolved (`registry-livestock-sales.ts:819-820`; `registry-livestock.ts:1710-1715`).
- Counts: confirmed 3, corrected 0, invalidated 0, new 2.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-MILK` - Milk shipment components/SCC aggregated across all settled lots. Source: `tools/livestock/registry-livestock-sales.ts; engine/dairy-operations.ts`. Test: `tests/unit/engine/enh-milk-shipment-pricing.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
