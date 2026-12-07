# Gate 3 — Progressive and bounded

## Trace tuple

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/machinery.ts#breakdownHazard]]`, `[[src/farmbench/engine/machinery.ts#weatherWearMultiplier]]`, `[[src/farmbench/engine/machinery.ts#machineryNeglectUpliftWithLedger]]`, `[[src/farmbench/engine/machinery-system.ts#tillageImplementBreakageHazard]]`, `[[src/farmbench/engine/machinery.ts#machineColdExposureLossPct]]` |
| Persisted state | condition, engineHours, mudWorkHours, coldExposureCount |
| Evidence class | source-verified |

## Assessment

Passes with explicit clamps:

- Breakdown hazard `min(0.25, 0.01 + 0.15·conditionFactor·hoursFactor)`
  (`machinery.ts:317-327`); the system adds neglect + cold and caps the combined
  probability at `0.6` (`machinery-system.ts:441-448`).
- Mud/freeze wear multipliers 2.5 / 1.6, cold-season wear ×4
  (`machinery.ts:173-181`, `machinery-system.ts:449-451`).
- Tillage break hazard capped at 0.12 (`machinery-system.ts:1674-1705`).
- Cold exposure loss is bounded to 8 points and decays with repeat exposure
  (`machinery.ts:1525-1542`; `machinery-system.ts:2578-2582`).
- Neglect uplift is derived from overdue hours and ledger debt points, not an
  arbitrary reset (`machinery.ts:2002-2022`).

No unbounded integer growth; wear per pass is capped at 5.
