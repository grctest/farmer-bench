# 04 — Effective

The intended production, quality and compliance variables change, and settlement
consumes persisted truth rather than caller labels.

Evidence class: **source-verified**.

## Evidence matrix

| Outcome | Engine mutation | Symbol | Evidence |
|---|---|---|---|
| Milk volume | `collect` draws the herd's `productUnitsByProductId.milk` bucket into a `LIV-…` inventory lot; per-cow `milkLbDay` stamped | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Yield model | `productUnitsPerHead` = Wood `dailyMilkKg` × 2.20462 × `missedMilkingFactor` × mastitis × TMR × parlor condition / 4 (per phase) | `engine/livestock-tick-helpers.ts#productUnitsPerHead`; `engine/livestock.ts#updateLivestock` | source-verified |
| Milking frequency | `set_milking`/`manage_livestock` `timesPerDay` persists `milkingsPerDay` 2 or 3 only; 3× gives a 1.15 yield factor and higher mastitis pressure | `tools/livestock/registry-livestock-husbandry.ts#setMilkingLivestock`; `engine/dairy-operations.ts#dailyMilkKg` | source-verified |
| Missed-milking penalty | one factor per missed session (15%), capped at 3; reachable penalty when a session is genuinely not run | `engine/dairy-operations.ts#missedMilkingFactor` | source-verified |
| Mastitis / SCC | `milkAndBlock` rejects at SCC > 400; `sccApplied = herd.scc + calibration penalty`; lagged calibration ×0.9 components | `engine/dairy-operations.ts#milkAndBlock`; `registry-livestock.ts#collectLivestock` | source-verified |
| Tank temperature | persisted `herd.tankTempC` drives `milkAndBlock` (`TEMPERATURE` block); a caller `tankTempC` is reported but not used | `registry-livestock.ts#collectLivestock`; `engine/dairy-operations.ts#tankDumpShare` | source-verified |
| Withdrawal / residue | `checkLivestockSaleAllowed`, `saleGateForHerd` → `WITHDRAWAL_BLOCKED`; persisted `antibioticScreenPositive` → reject | `registry-livestock.ts#collectLivestock` | source-verified |
| Quality pricing | `milkComponentPricing({…, skillFactor: workerSkillFactor(state, boundMilker)})`; grade frozen on the lot at collect; `sell_product` / `milkOutletBlock` re-derive from persisted state and ignore caller grade/price | `registry-livestock.ts#collectLivestock`; `engine/dairy-operations.ts#milkOutletBlock` | source-verified |
| Skill effect | `workerSkillFactor` applies skill (capped +0.1), seam performance and fatigue debit to the milk multiplier | `engine/workforce.ts#workerSkillFactor` | source-verified |
| Wage effect | `milkingWageCents = milkingWageHours * milker.hourlyWageCents` accrued to `payAccruedCents`, settled to `wagesPayableCents` at Night | `registry-livestock.ts#collectLivestock`; `engine/labor.ts#updateWorkerDay`, `#settleWorkerPay` | source-verified |
| Parlour wear | `applyMachineWear` + `rollBreakdown` (2-day outage on break) + `linerHours` | `registry-livestock.ts#collectLivestock` | source-verified |
| Capacity | `parlorHoursForState` deducted from `crewHours` in `get_action_capacity`; session occupancy gate `PARLOR_BUSY` present but unreachable | `engine/scheduler/capacity.ts`; `registry-livestock.ts#collectLivestock` | source-verified |

## Defects

- **MILK-01 (Medium):** the stall cap limits the cow **count** passed in
  `animalIds` but not the milk volume: `resolveProductUnitDraw` draws the whole
  herd bucket regardless of how many cows were milked, so a 1-cow subset drains
  every cow's accrued milk.
- **MILK-08 (Medium):** `fatigueGainForHours` is 0 for ≤8 h, so the fatigue
  debit inside `workerSkillFactor` never fires from parlour work.
- **MILK-09 (Medium):** `PARLOR_BUSY` never triggers because `parlorSessionCows`
  is always rewritten to 0.

## Stage verdict

**Effective** for one session; the stall/volume mismatch is a real partial
mechanic but does not break yield, quality or settlement.
