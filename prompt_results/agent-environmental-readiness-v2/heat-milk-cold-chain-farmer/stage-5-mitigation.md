# Stage 5 — Mitigation

**Question:** do cooling actions mutate tank state rather than only warn?

**Design intent:** `lat.md/tool-catalog.md#Field and animals` lists `manage_dairy` in animal care; `lat.md/livestock.md:71` describes the cooler as the active removal lever.

**Source-verified tool surface (`src/farmbench/tools/registry/animal-care.ts:1674-1890`):**
- `bind_tank` (`:1714-1757`) sets `herd.tankMachineId` to a serviceable `bulk_tank` machine; returns `UNKNOWN_MACHINE` with `enablingTool: buy_machine` and `COOLER_UNAVAILABLE` with `enablingTool: repair_machine` — enabling tools are present.
- `cool_tank` (`:1759-1788`) charges `COOL_TANK_COST_CENTS = 900` and sets `tankTempC = TANK_TEMP_TARGET_C (3)` — a real inventory-state mutation.
- `service_cooler` (`:1790-1830`) charges `COOLER_SERVICE_COST_CENTS = 4,500` and writes `herd.cooler = {capacityCPerTick: servicedCoolerCapacityCPerTick(ambientC), working: true, lastService*}` — real, ambient-sized capacity mutation.
- `get_dairy_status` (`:1832-1859`) is read-only and reports `holdsTarget`.

**Coupling verified:** `coolerForHerdWithTank` (`dairy-operations.ts:299-314`) and `bulkTankCoolerCapacityCPerTick` (`:280-296`) scale the installed capacity by bound-machine condition and thermostat lapse, so buying/repairing the tank machine is not cosmetic. `servicedCoolerCapacityCPerTick` (`:193-201`) is bounded by `COOLER_MAX = 5`, which exceeds the worst passive gain of 4 — the lever can always hold target on hot days.

**Broken / missing:**
- MEDIUM — `cool_tank` resets temperature but does not clear `coolerFailure`; with the failure event active, `nextTankTempC` re-adds 3 °C/tick and disables removal, so the 900-cent action buys one tick, not recovery. `resolve_emergency` in `src/farmbench/tools/registry/labor.ts:1570,1733-1744` settles the cooler_failure emergency with real loss posting, but there is no `manage_dairy` action that repairs the cooler itself.
- LOW — `service_cooler` is all-or-nothing at 4,500 cents; a cash-constrained agent gets `INSUFFICIENT_FUNDS` with no partial option.

**Fix:** add `action=repair_cooler` in `manage_dairy` that clears the persisted failure seam through the same authority `coolerFailure` reads, and add `enablingTool: resolve_emergency` to the `tankDumpNotice` COOLER_FAILURE result.
