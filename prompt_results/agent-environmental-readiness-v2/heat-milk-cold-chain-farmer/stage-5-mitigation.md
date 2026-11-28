# Stage 5 — Mitigation (heat–milk cold chain)

## Intent

`lat.md/tool-domains.md` and `lat.md/tool-catalog.md` intend cooling actions that mutate tank state, with enabling tools, before saleable milk is lost.

## Verified implementation

`manage_dairy` (`tools/registry/animal-care.ts:1700-1830`) exposes three real mutations:

- `bind_tank` (`:1711-1755`) writes `tankMachineId` after validating a serviceable `bulk_tank`; failures carry `enablingTool: 'buy_machine'` / `'repair_machine'`. `source-verified`.
- `cool_tank` (`:1756-1785`) charges `COOL_TANK_COST_CENTS` and sets `tankTempC = TANK_TEMP_TARGET_C`. `source-verified`.
- `service_cooler` (`:1787-1823`) charges a flat `COOLER_SERVICE_COST_CENTS` and installs `servicedCoolerCapacityCPerTick(ambientC)` with `working: true`. `source-verified`.

## Verdict

**Partial.** Two gaps:

- **F1 (MEDIUM):** `cool_tank` and `service_cooler` do not clear the `cooler_failure` event. `coolerFailure` is re-derived each tick from `isEventActive(state.events, 'cooler_failure', ticks)` (`engine/livestock.ts:370`), so the next tick re-adds the warming band. There is no `repair_cooler` action. `source-verified`.
- **F3 (LOW):** `service_cooler` is all-or-nothing at a flat `COOLER_SERVICE_COST_CENTS` (`animal-care.ts:1788-1822`); a cash-poor agent cannot buy a partial capacity tier. `source-verified`.

## Fixes

- Add `action=repair_cooler` that writes the same persisted seam `coolerFailure` reads (or expires the event), and attach `enablingTool: 'manage_dairy action=repair_cooler'` to the `COOLER_FAILURE` dump notice/result.
- Add a bounded `partial` service fraction installing `requiredCoolerCapacityCPerTick(ambientC) × fraction` at a proportionally reduced cost.
