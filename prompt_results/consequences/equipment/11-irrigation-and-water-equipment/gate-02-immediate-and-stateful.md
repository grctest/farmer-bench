# Gate 2 - Immediate and stateful

First material effect changes persisted field water/soil moisture, crop,
livestock water, pivot/well/pump/structure condition or liability.

## First persisted mutations (source-verified)

| Trigger | First mutation |
|---|---|
| Irrigation completion | `field.soil.waterMm` raised to target, `water.usedMl` raised, energy expense posted, pivot/right stamps, possible `PIVOT_UNIFORMITY`/`IRRIGATION_OVERAPPLICATION` notice |
| Over-allocation | `irrigation_allocation` violation recorded while applied mm is clamped |
| Winterisation | field `winterisedYearIndex/Day`; 6,000c posted by the tool |
| Missed winterisation + cold snap | `burstUntilDay`, `burstCostPosted`, balanced `repairs`/`cash` posting at Night |
| Pivot service | `pivotUniformityPct` raised, 6,000c `repairs` posting |
| Inspect pivot | `pivotUniformityPct` written from caller reading (free) - F2 |
| Pump/well failure | asset `failed: true`, `pumpDependentOrdersGate` blocks dependent orders |
| Stock-water freeze | trough record, ice-breaking cost, herd water reserve effect |
| Water-system storm/flood | structure/asset condition and resale write-down once per event |
| Fire | condition loss, `outOfService`, cleanup cost once |

## Verdict

Every trigger persists state (moisture, water use, ledger, condition, notice,
liability).
