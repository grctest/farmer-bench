# Stage 4: Settings and calibration: best and worst

**Stage verdict: Fully functional** — all claims **source-verified** from current `src/`; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `configure_machine` admits concave/fan/speed/rotor/sieve args; `calibrate_equipment` admits `kind: combine` |
| Reachable | PASS | `CALIBRATION_KINDS` includes `combine`; `calibrationKindsForMachine` accepts it for this tier; settings bounds validated at order create and activation |
| Executed | PASS | `applyCalibrationConsequences` and `applyCombineLoss` run in the machinery system's per-tick pass |
| Effective | PASS | graded lot quantity and value are multiplied by rotor loss and cracked-grain dockage; base loss removed by calibration |
| Observable and recoverable | PASS | `get_machinery_status` exposes `combineSettings` and `calibrationDays`; `COMBINE_SETTINGS_LOSS` notice with enabling tool |
| Settled and durable | PASS | `combineLossApplied` idempotency stamp, canonical lot persistence, invariants post-invoke |
| Repeatable and economical | NOT VERIFIED | no seeded dispatcher run was executed |

## End-to-end trace

| Step | Current source (exact symbol) | Evidence |
|---|---|---|
| Windows | `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`: concave 4–20 mm, fan 600–1200 rpm, max ground speed 8 kph; `#COMBINE_ROTOR_LOSS_BASE_PCT = 2` | source-verified |
| Loss math | `src/farmbench/engine/machinery.ts#combineRotorLossPct`: base 2, +1 per out-of-window concave/fan, +1.5 per kph over 8, capped at 12%; `#crackedGrainDockPct`: concave<6 / <3, rotor>1100, interaction, capped 4% | source-verified |
| Setting write | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` lines 553–660 reads and stamps `machine.combineSettings` with aliases; `src/farmbench/tools/registry-work-order-harvest.ts#combineSettingsInBounds` (0–30 mm, 400–1500 rpm, 2–12 kph) applies at create and `registry-work-order-activation.ts` at bind — so out-of-window-but-in-bounds settings (e.g. 30 mm, 1500 rpm, 12 kph) are reachable and priced, not silently clamped | source-verified |
| Calibration clock | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`/`#CALIBRATION_INTERVAL_DAYS` include `combine` with 365 days; `#calibrationOverdue` returns true when no stamp exists | source-verified |
| Calibration tool | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` refuses non-applicable kind, laid-up machine or freezing day, pays worker hours, stamps `calibrationDays[kind] = dayOrdinal(...)` | source-verified |
| Settlement | `src/farmbench/engine/machinery-system.ts#applyCombineLoss` (called at line 666): gates by catalog `kind === 'combine'`, merges `machine.combineSettings` with `order.effectData`, computes `combineOverdue`, sets `lossPct = overdue ? raw : max(0, raw − 2%)`, `dockPct`, writes `lot.quantity = floor(qty × (1−loss))`, `lot.valueCents = round(value × (1−loss) × (1−dock))`, stamps `combineLossApplied`, emits `COMBINE_SETTINGS_LOSS` notice | source-verified |
| Caller order | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` runs `applyCalibrationConsequences` then `applyCombineLoss` every tick (`systems.ts` supplies the equipment catalog view via `registerEquipmentView`) | source-verified |

## Entity-specific checks

- Best: calibrated combine, concave 4–20 mm, fan 600–1200 rpm, speed ≤8 kph → `lossPct = 0` (the 2% base is cleared) and `dockPct = 0`; graded bushels equal harvested bushels.
- Worst: never-calibrated combine with 12 kph and tight concave → base 2% + speed 6 pts + concave/fan penalties (capped 12%) and up to 4% dockage; `applyCombineLoss` lowers persisted quantity and value.
- A never-calibrated opening combine is overdue by construction (`calibrationOverdue` with undefined stamp), so the 365-day clock is live in year 1.

## Findings

- No stage-specific finding. The prior `C7-CAL-SCOPE` item (twelve calibration kinds) does not affect `combine_class7`, which is explicitly one of the twelve.

Back to the [index](README.md).
