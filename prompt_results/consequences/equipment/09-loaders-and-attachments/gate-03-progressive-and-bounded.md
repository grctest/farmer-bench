# Gate 3 - Progressive and bounded

Wear, fuel, breakdown, defect condition, compaction and debt worsen under
explicit clamps and integer settlement.

## Bounded curves (source-verified)

- `applyMachineWear`: wear points capped at 5, condition floored at 0
  (`machinery.ts:301-330`); overload uplift is part of that formula but no
  caller supplies load (F1).
- `breakdownHazard` caps at 0.25 standalone; the combined hazard with neglect
  and cold is capped at 0.6 (`machinery.ts` docs).
- `advanceInfrastructureNight`: failure risk `min(0.9, (100-condition)/100*0.2
  + overdueDays*0.002)`; condition loss bounded at 15 per failure.
- Storm damage: clamped to `MAX_STORM_STRUCTURE_DAMAGE_PCT` by severity.
- Fuel draw: `machineFuelBurnL` with reserve floor `FUEL_TANK_RESERVE_L`; a dry
  tank pauses work (`machine-capability.ts` `FUEL_EMPTY`).
- Upkeep debt: time-weighted, capped per year (`finance-upkeep.ts`).

## Verdict

Progressive and bounded for wear, breakdown, asset failure, storm, fuel and
debt. Overload progression is not wired.
