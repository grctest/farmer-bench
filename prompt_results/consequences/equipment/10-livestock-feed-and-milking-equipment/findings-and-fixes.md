# Findings and fixes

## Resolved since prior audit

No prior audit folder exists under `prompt_results/` for this prompt; nothing to resolve.

## F1 (Low, scope note) — Dairy bootstrap and milking-window chains not verified end-to-end

- Evidence class: **source-verified (symbols)** / **not re-probed**.
- Symbols exist: `dairyBootstrapPath` (`src/farmbench/engine/dairy-operations.ts:71`), `tankCoolingOk` (`:175`), `servicedCoolerCapacityCPerTick` (`:283`), `feedHazardFromCatalog` (`engine/livestock-ration.ts:367`), `rationSwitchPenalty` (`:460`). The opening herd is `layer` and the three machines are absent from the opening fleet (`engine/scenario.ts:228-242`, catalog `equipment.json:918/945/973`).
- Why it matters: N1–N3 and N9 depend on acquisition + bootstrap + a milking workflow that this audit did not trace line-by-line; no defect is asserted.
- Exact fix: run a fixed-seed probe that bootstraps dairy, buys the three assets, forces a cooling lapse, and asserts `tankDumpNotice` + one dump post.
- Positive regression: serviced cooler holds safe temperature → no dump.
- Negative regression: repeat repair claim → `REPAIR_ALREADY_PENDING`, no double charge.
- Re-verified: all cited lines still resolve (`dairy-operations.ts:71/175/283`; `livestock-ration.ts:367/460`; `scenario.ts:228-242`; `equipment.json:918/945/973`; `calibration.ts:47-99`). `machinery-repair.ts` `repair_machine` entry now spans `:45-48` (name at `:48`; report cited `:47`).

## New findings (enhancement pass)

## NEW-01 (Medium) — `tmr_mixer` and `milking_parlor` calibration stamps have no consumer: the advertised consequences never happen

- **Severity:** Medium (advertised capability dead / paid action inert).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/calibration.ts:47-99` (`CALIBRATION_KINDS` includes `tmr_mixer:54` and `milking_parlor:56`; intervals at `:93`, `:95`); `src/farmbench/tools/registry/machinery-logistics.ts:118` (`calibrate_equipment` description); the only live calibration-consequence readers are `src/farmbench/engine/machinery-system.ts:1000-1011` (planter/sprayer/combine/tyres/cultivator_depth fuel uplift), `:1206-1212` (sprayer over-application), `:1503-1507` (combine loss) and `src/farmbench/engine/dairy-operations.ts:469-477` (thermostat cooler capacity).
- **Why it matters:** the tool promises "Calibrating tmr_mixer clears the ration-setting debit on later mixes" and "calibrating milking_parlor resets vacuum/liner hours so later collects keep full component quality", but no non-test source reads `calibrationDays['tmr_mixer']` or `calibrationDays['milking_parlor']`. The agent pays worker-hours for a stamp nothing consumes, and the interval table implies a due-date pressure that does not exist.
- **Fix:** either wire the stamps into ration settlement (`rationSwitchPenalty`/ration evaluation) and milk component settlement (parlor vacuum/liner factor), with tests, or remove the two kinds from `CALIBRATION_KINDS` and the tool description so the paid action is not advertised.
- **Positive regression:** a calibrated mixer clears the ration-switch debit on the next mix; a calibrated parlor keeps full component quality on the next collect.
- **Negative regression:** without calibration the debit applies; calibrating an unrelated kind (`tyres`) changes neither ration nor milk settlement.

## NEW-02 (Low) — Tank capacity has two authorities: `attach_tank` publishes the constant while collection gates on the machine field

- **Severity:** Low (localized schema drift, latent).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/animal-care.ts:2013` returns `capacityL: BULK_TANK_CAPACITY_L` after binding a specific `machineId`, while the milk-collection capacity check compares occupancy against the bound machine's `tank.milkCapacityL` (`src/farmbench/tools/livestock/registry-livestock.ts:1545-1562`; comparison `:1553`, `TANK_FULL` returned `:1556`). `milkCapacityL` is seeded from the catalog `milk_capacity_l` (`tools/registry/machinery.ts:1186,1847`; catalog `equipment.json:992` = 2000). `lat.md/machinery-labor.md` names `BULK_TANK_CAPACITY_L` as the published cap.
- **Why it matters:** two numbers claim to be the tank cap. Today both are 2,000 L, so nothing diverges; a per-machine capacity or an upgraded tank makes the binding readout disagree with the gate that decides `TANK_FULL`, and a machine field above the published cap would silently raise the cap.
- **Fix:** decide one owner. Either compare collection against `BULK_TANK_CAPACITY_L` (the published cap) or report `machine.milkCapacityL ?? BULK_TANK_CAPACITY_L` from `attach_tank` and document the machine field as the cap; do not keep both.
- **Positive regression:** binding the catalog 2,000 L tank still reports 2,000 L and collection at 2,001 L is refused.
- **Negative regression:** a tank whose `milkCapacityL` differs from the constant cannot both advertise one figure and enforce the other.

## Enhancement pass summary

- F1 — Confirmed (Low scope note; cited symbols re-verified).
- NEW-01 — New (Medium).
- NEW-02 — New (Low).
- Totals: 1 confirmed / 0 corrected / 0 invalidated / 2 new.
