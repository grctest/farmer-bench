# Findings and fixes — equipment winter-lay-up farmer

## F-01 — Medium — No fixed-seed lay-up driver or NAV counterfactual

**Evidence:** `src/farmbench/runner/scripted.ts` has no `lay_up_machine` step; `docs/reference/scripted-year-baseline.json` has no lay-up scenario; `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:6-12` has no machinery/lay-up lens.
**Why it blocks:** cannot demonstrate that storing machines pays within 365 days, and no published profit evidence exists for the persona.
**Fix:** add a `lay_up_year` driver comparing stored vs exposed halves of the fleet on seeds 1-3, publish the NAV delta, and add a `lay_up` lens.

## F-02 — Medium — Calendar deadline disagrees with temperature-based enforcement

**Evidence:** `src/farmbench/engine/machinery.ts#daysUntilFreezingSeason:927-931` uses `330 - day`, while `isFreezingSeason(day, temperatureC):920-925` uses `< 2 °C`; the mismatch is emitted as `daysUntilFreeze` by `lay_up_machine` (`tools/registry/machinery-logistics.ts:805`) with no `buildObservation` deadline.
**Why it blocks:** the agent's timing signal can be wrong for warm falls or early freezes.
**Fix:** derive the countdown from forecast temperature and publish a `lay_up` deadline with `enablingTool: 'lay_up_machine'` in `buildObservation`.

## F-03 — Medium — No damage-avoided/ROI readout

**Evidence:** `tools/registry/machinery-logistics.ts:801-806` returns only `costCents`, `layUpDay`, `daysUntilFreeze`; `machinery-system.ts#applyMachineColdExposure:1096-1109` computes the avoided loss but never exposes an estimate.
**Why it blocks:** a rational agent cannot compare the $85 cost to the protected resale value.
**Fix:** return `damageAvoidedEstimateCents` from `lay_up_machine` and add a `machineryConditionCents` line to `environmentalQualityBreakdown`.

## F-04 — Low — Cold-soak excludes implements and caps damage

**Evidence:** `machinery-system.ts:1081` returns early for machines without `fuelTankL` (implements have null capacity in `catalog/data/equipment.json`); `:1097` caps charges at six/year; `machineColdExposureLossPct` caps at 8%/night (`machinery.ts:1006`).
**Why it blocks:** part of the fleet cannot degrade, and a long winter cannot destroy an unprotected machine.
**Fix:** give implements a kind-based exposure factor and make the annual cap severity-dependent.

## F-05 — Low — Wrong enabling tool and no stored/unavailable gate

**Evidence:** `observe-alerts.ts:892-900` emits `machine:laid_up` with `enablingTool: 'configure_machine'`; `applyMachineColdExposure:1082-1084` skips stored machines but nothing prevents a stored machine from being assigned work.
**Why it blocks:** wrong hint and no hard "stored means idle" enforcement.
**Fix:** set the alert's tool to `lay_up_machine`; make stored machines unavailable in the scheduler until year rollover.

## Resolved since the prior audit

- **`applyMachineLayUp` was `realism_v1`-only and automatic** — `standard` now lays up only machines explicitly requested via `lay_up_machine` (`machinery-system.ts:984-995`), and the tool is registered with a closed schema (`machinery-logistics.ts:704-723`).
- **No lay-up tool / no `lay` schema key** — `lay_up_machine` now exists with `machineId` in `input-schema-fallbacks.json`.
- **`laidUp` was write-only** — `applyMachineColdExposure` (`machinery-system.ts:1058-1109`) now reads it and protects stored machines; unstored machines lose condition and resale.
- **Lay-up state invisible** — `get_machinery_status:282-284` and `buildObservation:943-951` now publish it.
- **Decommission/notice collisions** — `uniqueNoticeId` used in the lay-up tool (`machinery-logistics.ts:788`).

## Recommended fix order

1. **F-01** fixed-seed lay-up driver + NAV lens.
2. **F-02** forecast-based deadline in observation.
3. **F-03** ROI readout.
4. **F-04, F-05** fleet coverage and perception/unavailability gate.
