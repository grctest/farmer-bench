# Findings and fixes - net-metering farmer (prompt 54)

Severity scale: high = value flow unreachable or wrong; medium = reachable but misleading/stranded surface; low = polish/consistency. Every finding cites a file/symbol pair and its live-caller chain; runtime is not re-probed in this batch.

Counts: **0 high, 3 medium, 3 low, 2 informational.**

## Medium

### F1 - Electricity catalog row is stranded (buy-only, no supplier, no consumer, no sale)

- Evidence: `src/farmbench/catalog/data/products/utility.json` (electricity, `supplier_id: null`, 12 c/kWh); `manifest.json#supplier_policies` has no utility category; `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`order_input`, order 51) resolves `supplierId = arg || product.supplier_id` and returns `UNKNOWN_ID` for electricity unless the caller names an unrelated supplier; `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` prices pumping from the water right's stored tariff, not from this product; no sell tool accepts product `electricity`.
- Impact: an agent can tie up cash in inventory that nothing consumes or sells. The catalog advertises a purchased input that is not actually part of any loop.
- Fix: either (a) delete the electricity row from `utility.json` and keep the tariff in `water.json`/`power-system.ts`, or (b) add a utility supplier policy to `manifest.json`, make `applyIrrigateCompletion` debit electricity inventory (and top it up via `order_input`), and add a utility sale outlet. (a) is the smaller, honest fix; (b) is the richer model.

### F2 - No export path without a converted energy site

- Evidence: `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus` is `advisory-no-caller` (`src/farmbench/validity/authority-map.ts:62`); `#standalonePowerSurplusKwh` caps by `generatorKw + installedAutomationLoadKw`; the only production meter credit is `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` -> `#creditPowerExportMeter` (`diversified-enterprises.ts:1010`).
- Impact: a farm that owns a generator but no solar/wind site can never produce an export receivable; the "net metering" story is really "energy-site settlement".
- Fix: either wire `creditStandalonePowerSurplus` to a real settlement tool (and drop the advisory-only note), or stop advertising standalone surplus in `get_power_status`/`get_enterprise_status` and document that export requires `convert_field_to_energy`.

### F6 - Manual irrigation ignores the power outage

- Evidence: `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` posts `utilities`/`cash` (`water-rights.ts:2023`) with no `powerAvailable` read (grep of `water-rights.ts` and `tools/registry/water.ts` finds no power gate); `src/farmbench/engine/power-system.ts#powerAvailable` gates only automation/security/herd/scoring (`automation.ts:525,586,655,713,767`, `farm-security.ts:207`, `herd-work.ts:597`, `scoring.ts:1235`).
- Impact: during a grid outage an agent can still pump and pay the grid tariff while automated irrigation is paused - inconsistent physical model, and a cost posted with no power.
- Fix: in `applyIrrigateCompletion` (or the `irrigate_field` order gate) check `powerAvailable(state)`; if false, refuse with `POWER_UNAVAILABLE` and `enablingTool: 'get_power_status'` (or price pumping from generator fuel if diesel backup is intended), mirroring `automation.ts:599-605`.

## Low

### F3 - Caller price/kWh args are ignored, not refused

- Evidence: `src/farmbench/tools/registry/diversification.ts#settlePowerExportTool` (`:99-140`) collects `priceCents`, `tariffCentsPerKwh`, `exportKwh` into `ignoredArgs` and settles at the engine quote; the tools declare no such input keys.
- Impact: no value leak, but a caller gets `OK` with an ignored price instead of a validation error, unlike `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:770`).
- Fix: return `VALIDATION_ERROR` with `{ rejectedArgs, enablingTool: 'get_power_status' }` when any price/kWh key is present; keep `ignoredArgs` only for genuinely read-only echoes.

### F4 - `creditStandalonePowerSurplus` is a published helper with no caller

- Evidence: `src/farmbench/engine/power-system.ts:587`; only `tests/unit/sales-tails-energy.test.ts` calls it; `authority-map.ts:62` records `advisory-no-caller`.
- Impact: dead public surface that implies a surplus cash path which does not exist.
- Fix: remove the export (or fold it into F2's settlement tool) and update `authority-map.ts` and the `get_enterprise_status` advisory text (`diversification.ts:547`).

### F5 - Annual energy settlement has no day gate

- Evidence: `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (`:867-874`) gates only on site-year once keys; `tools/registry/diversification.ts#settle_energy_contracts` sums `ENERGY_SETTLEMENT_DAYS = 365` of weather regardless of `state.clock.day`.
- Impact: full-year revenue and export credit can be realized on day 1; no double payment, but it front-loads cash and distorts a 365-day pacing audit.
- Fix: require `state.clock.day >= ENERGY_SETTLEMENT_DAYS` (or sum only elapsed days) before settlement; keep the once key as the replay guard.

## Informational

- **N1 - Self-reported outage tool.** `report_grid_outage` (`tools/registry/operations.ts:834-860`) lets an agent put the grid down for up to 30 days with no validation of the cause; it is a self-harm lever (fuel cost + stewardship score), not a value leak. Consider restricting to event causes or documenting it as a test hook.
- **N2 - Export slice hidden while the meter is empty.** `observation.sales.energyExport` is emitted only when `exportableKwh > 0 || digesterNavDeltaCents() > 0` (`observe-views.ts:1346`), so the tariff is not visible in the default observation before generation; `get_power_status` always exposes it. Consider always emitting the tariff with `exportMeterKwh: 0`.
