# Gate 2 — Immediate and stateful

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action | Field work order progress; breakdown/fire rolls on the machinery tick |
| Handler | `[[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]` |
| Engine mutation | `[[src/farmbench/engine/machinery.ts#applyMachineWear]]`, `applyMachineFireDamage`, `recordMachineSpill` |
| Persisted state | condition, engineHours, odometerKm, fuelTankL, outOfService, readyTick, workshopJobId, partsStatus, spill, lastFireEventId, coldStartRiskPct |
| Observation/alert | `MACHINE_GROUNDED`, `MACHINE_FIRE`, `MACHINE_SPILL`, `FUEL_RESERVE_LOW`, `IMPLEMENT_STRUCTURAL_BREAK` |
| Evidence class | source-verified |

## Assessment

Passes. The first material effect is a persisted machine write, not a notice:

- Wear: `applyMachineWear` reduces `condition` (capped at 5 points/pass) and
  increments `engineHours` (`src/farmbench/engine/machinery.ts:276-306`).
- Breakdown/structural break: `outOfService: true` + `readyTick` + `workshopJobId`
  (`machinery-system.ts:495-513`); a tillage implement has its own frame-break
  roll (`tillageImplementBreakageHazard`, capped 0.12).
- Fire: `applyMachineFireDamage` writes condition loss, `outOfService`,
  `readyTick` (5 days), `workshopJobId`, `lastFireEventId`
  (`src/farmbench/engine/machinery.ts:2364-2384`).
- Spill: `recordMachineSpill` persists one active bounded spill on the machine
  (`src/farmbench/engine/machinery.ts:2210-2236`).
- Fuel: tank draw respects the 5 L reserve floor and pauses the order when dry
  (`fuelBurnAgainstReserve`, `src/farmbench/engine/machinery.ts:1399-1419`).
