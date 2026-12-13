# Verification - wear, breakdown, capacity

## What was verified (source-verified)

- Capacity: `src/farmbench/engine/scheduler/capacity.ts:86-90`, `144-158`,
  `362-427`, `434-456`; capacity tool
  `src/farmbench/tools/registry/scheduler.ts:192-300`.
- Wear: `src/farmbench/engine/machinery.ts:301-334`; live callers
  `src/farmbench/engine/machinery-system.ts:504`, `526`; rate factor
  `machinery.ts:427-434`; consumers `engine/crop-operations.ts:443`,
  `engine/dairy-operations.ts:618`,
  `engine/livestock-tick-helpers.ts:538`.
- Breakdown and grounding: `machinery.ts:345-360`, `481-499`, `758-760`;
  `machinery-system.ts:425-580`, `1060-1130`; scheduler
  `engine/scheduler/index.ts:1724-1730`, `1803-1809`;
  `engine/scheduler/machine-capability.ts:175-190`.
- Repair and delay: `machinery.ts:1033-1107`;
  `tools/registry/machinery-repair.ts:110-145`, `238-330`, `330-460`;
  `engine/shop.ts:318-370`.
- Lay-up: `machinery-system.ts:2390-2393`, `2423-2440`, `2476-2600`;
  `tools/registry/machinery-logistics.ts:1567-1730`, `1810+`, `1943+`.
- Acquisition: `tools/registry/machinery.ts:848-1290`, `1923`;
  `engine/equipment-acquisition.ts:53-80`.
- Observation: `tools/registry/machinery.ts:655-810`;
  `engine/observe-views.ts:2002`, `2016`, `2075-2130`, `2257-2270`,
  `4278-4313`, `4510-4520`; `engine/observe-alerts.ts:1557`, `3816-3820`.
- Spare parts: `engine/scenario.ts:219-225`; `machinery-repair.ts:244-296`,
  `423-432`; no catalog entry (grep over `catalog/`).

## What was not verified

- No dispatcher probe (including the maintenance-shop style probe named in the
  prompt) and no fixed-seed run: source-only batch, runtime **not re-probed**.
- No full test suite and no `lat check`.
- The exact condition trajectory under a seed was not computed; the grounding
  threshold (40) and wear cap (5/pass) are read from source.
- Season NAV impact of wear/repair was not measured.

## Queries and reads used

- `grep` for `applyMachineWear|rollBreakdown|machineGrounded|repairQuoteCents|repairPartsDelayDays|MACHINE_LAY_UP_NOTICE`,
  `machineWorkedRateFactor`, `machineDelivered`, `machineLaidUpForYear`,
  `spare-parts`, `layUpRequested`, `trafficability` over `src/` and `tests/`.
- `read` of `machinery.ts:290-360`, `470-530`, `745-775`, `1020-1115`,
  `1589-1600`; `machinery-system.ts:180-395`, `425-600`, `1090-1130`,
  `2280-2320`, `2370-2430`, `2470-2610`; `capacity.ts:130-260`, `362-456`;
  `machinery-repair.ts:110-145`, `238-330`, `330-460`;
  `machinery-logistics.ts:1560-1730`; `scheduler/index.ts:600-740`, `940-1000`,
  `1200-1260`, `1700-1830`; `tools/registry/scheduler.ts:190-300`.
- `lat.md` reads: `machinery-labor.md` (machinery wear, acquisition),
  `scheduler.md` (capacity, crew caveat), `simulation.md`, `spatial-internals.md`.

## Evidence summary

| Claim | Evidence | Class |
|---|---|---|
| Slots follow delivered/serviceable/non-laid-up fleet minus grounded | `capacity.ts:391-413` | source-verified |
| Wear is live and lowers condition/resale | `machinery-system.ts:504`, `526`; `machinery.ts:301-334` | source-verified |
| Breakdown grounds and pauses the order | `machinery-system.ts:493-580` | source-verified |
| Repair withholds the slot and posts a once-keyed charge | `machinery-repair.ts:330-452` | source-verified |
| Lay-up removes the slot and posts 8,500c | `machinery-system.ts:2476-2588` | source-verified |
| Lay-up can charge repeatedly | `machinery-system.ts:2529-2546` + draw-out tool | source-verified (derived) |
| Spare parts cannot be restocked; dealer path does not consume them | `scenario.ts:219-225`, catalog grep, `machinery-repair.ts:244-296` | source-verified |
| Empty fleet reports 1 machine | `capacity.ts:410-413` | source-verified |
| Manual lay-up branch unreachable | `machinery-system.ts:2476-2497` | source-verified |
| Season-level evidence | not run | runtime not re-probed |
