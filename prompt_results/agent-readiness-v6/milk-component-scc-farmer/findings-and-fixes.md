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

## MC-03 - SCC thresholds are duplicated and the pricing rejection branch is unreachable

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/dairy-operations.ts#milkAndBlock`/`milkOutletBlock` (`sccLimit: 400` at `registry-livestock.ts:1663` and `registry-livestock-sales.ts:900`), `#milkSccDiscountFactor` (lines 1036-1043), `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY.sccRejectCellsPerMl` (750_000, line 226).
- Why: the gate dumps above 400 (thousand cells/ml = 400k cells/ml), while pricing only rejects at 750k cells/ml. The pricing `rejected` branch (`dairy-operations.ts:1130`) can never be reached through the gated path, and the two numbers can drift apart independently.
- Exact fix: import one shared SCC limit constant from `dairy-operations.ts` into both the gate and `sccPriceAdjustmentCentsPerCwt` call, or document explicitly that pricing's rejection is a defensive backstop.
- Positive regression: a herd at 450k is dumped by the gate and never reaches pricing.
- Negative regression: a herd at 300k is priced with the correct discount and is not dumped.

## MC-04 - Diagnostic `nextDueDay` is year-blind

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (line 257: `Math.min(365, (lastOrdinal + profile.intervalDays) % 365) || 365`).
- Why: the due ordinal is an absolute day count, but it is reduced modulo 365 and clamped, so a task due after the year boundary is reported on a day in the current year (e.g. day 400 -> 35). The agent can plan work on the wrong date.
- Exact fix: return `{ dueYearIndex, dueDay }` derived by division, as `scheduleSyncProtocol` does, instead of a single clamped day.
- Positive regression: a task last done on day 350 with a 60-day interval reports year+1 day 45.
- Negative regression: a task due within the same year reports the exact day.
