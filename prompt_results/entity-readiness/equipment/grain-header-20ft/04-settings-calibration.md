# 4. Settings and calibration

## Scope

Header/combine settings windows (concave, fan, ground speed), persisted
configuration, measured loss, observable status, and rejection of an
uncalibrated or invalid setting.

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Published setting windows exist | `machinery.ts#COMBINE_SETTING_WINDOWS` (line ~1778): concave 4–20 mm, fan 600–1200 rpm, max speed 8 kph | source-verified | pass |
| Windows are catalog/state driven | Hardcoded `as const`; no catalog/config provenance | source-verified | **fail (GH-01, Medium)** |
| Combine settings persisted on the machine | `configure_machine` writes `machine.combineSettings` (`machinery-configure.ts:667-701`) | source-verified | pass |
| Settings read at settlement | `combineLossFromSettings` (`harvest.ts:361`) called from `crop-completion-harvest.ts:1113` and `crop-zone-commit.ts:495`; `applyCombineLoss` (`machinery-system.ts:1571`) calls `combineRotorLossPct`/`crackedGrainDockPct` | source-verified | pass |
| Too-fast speed / out-of-window concave/fan lose real bushels | `combineLossFromSettings` clamps rotor loss; `harvestToInventory` multiplies quantity by `1 - lossPct/100` and value by `(1-loss)(1-dock)`; `applyCombineLoss` floors integer quantity and stamps `combineLossApplied` | source-verified | pass |
| Thresholds are single-sourced | Duplicated thresholds in `combineLossFromSettings` (3/20/7/10) vs `COMBINE_SETTING_WINDOWS` (4/20/8) | source-verified | **fail (GHA-02, Low)** |
| Header on non-combine rejected | `checkMachineConfigure` combine-mount gate | source-verified | pass |
| Settings observable | `get_machinery_status` returns `combineSettings` and `calibration` rows | source-verified | pass |
| Uncalibrated combine not treated as calibrated | `calibrationOverdue` adds `COMBINE_ROTOR_LOSS_BASE_PCT` (2%) and raises `COMBINE_UNCALIBRATED`; default loss without stamp | source-verified | pass |
| Caller cannot forge a calibrated stamp | `calibrate_equipment` tool is the only writer; harvest args only supply settings, not `calibrationDays` | source-verified | pass |
| Committed expectations | `equipment-grain-header-20ft.test.ts` F-06 | committed-artifact | expectation only |

## Full trace

- **Exposed tools:** `configure_machine` (combine settings), `calibrate_equipment`
  (order 120, `machinery-logistics.ts`), `harvest_crop` (setting fields),
  `get_machinery_status`.
- **Handler:** `parseHarvestSettingFields` (`registry-work-order-harvest.ts:45`)
  validates bounds via `combineSettingsInBounds` and returns
  `COMBINE_SETTINGS_OUT_OF_BOUNDS`; `configure_machine` persists
  `combineSettings`.
- **Engine mutation:** `crop-completion-harvest.ts` computes
  `combineLoss` and reduces lot quantity/value; Night `applyCombineLoss`
  applies a second settlement only if the lot has no `combineLossApplied` stamp.
- **Scheduler/Night:** `createMachinerySystem` calls `applyCombineLoss`;
  `calibrationOverdue` reads `machine.calibrationDays['combine']`.
- **Persisted state:** `machine.combineSettings`, `machine.calibrationDays`,
  `lot.combineLossApplied`, `order.effectData.*Rpm/Mm/Kph`.
- **Observation/alert:** `get_machinery_status` returns `combineSettings`,
  `calibration.rows`, `overdueKinds`; notices `COMBINE_UNCALIBRATED` and
  `COMBINE_SETTINGS_LOSS`.
- **Ledger/NAV:** loss reduces inventory quantity/value (no cash posting);
  uncut dockage reduces sale proceeds at the elevator.
- **Evidence class:** source-verified.

## Stage verdict

**Partially functional.** Settings are persisted, observable and consequential.
The windows are constants rather than catalog data (GH-01), and the two loss
paths disagree on their edge thresholds (GHA-02).
