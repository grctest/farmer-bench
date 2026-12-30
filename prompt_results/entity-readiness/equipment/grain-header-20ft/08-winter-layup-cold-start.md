# 8. Winter, cold and storm exposure

## Scope

Covered shed lay-up, uncovered storm/flood/freeze damage, observable storms and
a recoverable path (cover, move, repair).

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Lay-up tool exposed with non-destructive codes | `machinery-logistics.ts#layUpToolEntry` (order 72.8, `lay_up_machine`, phase `M/A/E`); `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `MACHINE_BUSY` | source-verified | pass |
| Lay-up posts one cost | `MACHINE_LAY_UP_COST_CENTS` (8,500¢) `repairs` debit / `cash` credit via `postLedgerEntry` | source-verified | pass |
| Lay-up protects from storm | `machineStormSheltered` (`infrastructure-assets.ts:1644`) returns true for laid-up machines whose shed is serviceable | source-verified | pass |
| Storm damages uncovered stored headers | `applyMachineStormDamage` (`infrastructure-assets.ts:1668`) is called live from `engine/events.ts` (~1196), reduces condition and recomputes resale, emits `MACHINE_STORM_DAMAGE` | source-verified | pass |
| Prompt-named structure helper reaches machines | `applyStructureWeatherDamage` damages structures/infrastructure assets only; the machine path is the separate `applyMachineStormDamage` | source-verified | drift only (GHA-03, Low) |
| Flood protection reaches machines | `protectAssetsFromFlood` (`infrastructure-assets.ts:1865`) sets `floodSafe`/`floodProtectedThroughDay`; live from `protect_flood_assets` (`infrastructure.ts:925`), posts sandbag cost | source-verified | pass |
| Uncovered winter lay-down produces real loss | No lay-up → storm damage (above); cold soak via `COLD_START_UPSET_PCT`/`COLD_WEAR_MULTIPLIER` from `machinery-system.ts:472` | source-verified | pass |
| Covered maintained header emerges serviceable | `unlay_machine` stated seam; laid-up machine excluded from work, restores next year; `machineLaidUpForYear` compares years | source-verified | pass |
| Storm observable and recoverable | `MACHINE_STORM_DAMAGE` notice names `repair_machine`; `get_machinery_status` shows condition; `lay_up_machine`/`protect_flood_assets` prevention | source-verified | pass |
| Committed expectations | `equipment-grain-header-20ft.test.ts` F-08a | committed-artifact | expectation only |

## Full trace

- **Exposed tools:** `lay_up_machine`, `unlay_machine`,
  `draw_machine_from_layup`, `protect_flood_assets`, `repair_machine`.
- **Handler:** `layUpToolEntry` validates shed availability/capacity/condition
  and busy state, then posts and stamps.
- **Engine mutation:** lay-up writes `laidUp`, `layUpYearIndex`, `layUpDay`,
  `layUpStructureId`; storm writes condition, resale, `stormDamagePct`,
  `lastStormDamageDay`, `cause`; flood writes `floodSafe` and expiry.
- **Scheduler/Night:** `createMachinerySystem` blocks laid-up machines from
  capacity and work; the event system invokes storm damage on weather events.
- **Persisted state:** `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`,
  `floodSafe`, `floodProtectedThroughDay`, `condition`, `resaleValueCents`.
- **Observation/alert:** `machine:laid_up`, `machine:cold_start` alerts;
  `MACHINE_STORM_DAMAGE` notice; `get_machinery_status` lay-up/flood flags.
- **Ledger/NAV:** lay-up debit; storm write-down lowers NAV; shed repair via
  `repair_structure`; flood protection from `repairStructure` ledger account.
- **Evidence class:** source-verified.

## Stage verdict

**Fully functional (source-verified).** Protection, damage, observation and
recovery are all live. The prompt's named structure helper is not the machine
path; the real path is `applyMachineStormDamage` (documentation-only drift).
