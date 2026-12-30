# Stage 09 — Milker duties and interactions with herds, milk, machines and stakeholders

Prompt section 3.9.

Evidence class: **source-verified**.

## Evidence matrix

| Check | Result | Symbol | Evidence |
|---|---|---|---|
| Milking changes milk yield / tank | `collect` consumes the bucket, creates the milk lot, records `bulkTankUsedL` and `milkingParlorMachineId`; `milkingsToday` increments | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Milk volume is state-derived | `productUnitsPerHead` from Wood curve, frequency factor 1.15 for 3×, missed-milking factor, mastitis, TMR, parlor condition | `engine/livestock-tick-helpers.ts#productUnitsPerHead` | source-verified |
| Tank temperature | `dairyTankTick` (Night) + bound `bulk_tank` capacity (2000 L) and serviceability; occupancy in litres | `engine/dairy-operations.ts#dairyTankTick`, `#bulkTankOccupancyLitres` | source-verified |
| SCC / mastitis quality | SCC discounts price, >400 dumps; mastitis lifts SCC; treat clears with withdrawal | `engine/dairy-operations.ts#milkSccDiscountFactor`, `#milkComponentPricing`, `#mastitisSccUplift` | source-verified |
| Parlour machine capacity | stall cap enforced (`requestedCows > parlorStalls` → `PARLOR_OVER_CAPACITY`); session occupancy gate `PARLOR_BUSY` present but unreachable | `registry-livestock.ts#collectLivestock` | source-verified |
| Parlour wear | `applyMachineWear`, `rollBreakdown` (2-day outage), `linerHours` | `registry-livestock.ts#collectLivestock` | source-verified |
| Parlour condition affects yield | `machineWorkRateFactor(parlorCondition)` in `productUnitsPerHead` | `engine/livestock-tick-helpers.ts` | source-verified |
| Observation reports the bucket | `parlourCrew` per herd: `milkingsDue/Done/Missed`, `tankTempC`, `scc`, `mastitisCases`, `withdrawalTicks`, `qualifiedCrew`, parlor machine status, and an `enablingTool` | `engine/observe-views.ts` | source-verified |
| Worker observation | `specialty`, `parlorQualified`, `qualifiedOperations` | `engine/observe-views.ts` | source-verified |
| Stakeholders | milk sale via `sell_product`; processor/alternate outlets share `milkOutletBlock`; no milker-specific counterparty | `engine/dairy-operations.ts`; `tools/livestock/registry-livestock-sales.ts` | source-verified |

## Findings

- **MILK-01 (Medium):** the stall cap bounds the cow count (`animalIds`), not the
  collected milk volume; `resolveProductUnitDraw` drains the whole herd bucket.
- **MILK-09 (Medium):** `PARLOR_BUSY` unreachable because `parlorSessionCows` is
  always persisted as 0 (the handler reads the previous value then writes 0).
- **MILK-05 (Medium):** the observation's `enablingTool` for an unstaffed parlour
  is `delegate_work_order`.

## Stage verdict

**Functional** for yield, tank, quality, wear and observation; the volume/stall
mismatch and the session-occupancy gate are partial mechanics.
