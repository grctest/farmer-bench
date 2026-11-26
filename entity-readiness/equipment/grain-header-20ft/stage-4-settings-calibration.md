# Stage 4 — Settings and calibration

**Verdict:** Partially functional. Settings are caller-supplied through the harvest work order and do change measured bushels, but the published `COMBINE_SETTING_WINDOWS` is a code constant (not persisted config), a second parallel loss path exists, and no tool writes `machine.combineSettings`.

## Persona basis
Seed none executed (runtime not re-probed); `standard`; opening `standard`; 365-day horizon. Evidence: source-verified.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `harvest_field` settings keys `cylinderConcaveMm/cylinder_concave_mm/cylinderConcave`, `fanRpm/fanSpeed/fan_rpm`, `groundSpeedKph/groundSpeed/ground_speed_kph`, `rotorSpeedRpm`, `sieveOpeningMm` (`input-schema-fallbacks.json#harvest_field`); handler reads them at `registry-work-order-harvest.ts:160-178` | source-verified |
| Registration / availability | `configure_machine` also exposes factory options but not combine settings; `harvest_field` domain `field_work` `M/A/E` | source-verified |
| Handler | bounds check 0–30 mm / 400–1500 rpm / 2–12 kph (`registry-work-order-harvest.ts:181-219`, code `COMBINE_SETUP_OUT_OF_BOUNDS`); effectData stamped (`:220-231`) | source-verified |
| Engine mutation | `combineLossFromSettings` (`engine/harvest.ts:189-239`) → `combineQuantityFactor` (`crop-completion.ts:995-999`); second path `applyCombineLoss` (`machinery-system.ts:736-810`) → lot quantity/value debit with `combineLossApplied` flag (`:796-808`) | source-verified |
| Scheduler / Night caller | `applyCombineLoss` runs per machinery tick (`machinery-system.ts:298`); completion settlement in scheduler (`engine/scheduler/index.ts:1674`) | source-verified |
| Persisted state + invariants | `harvestReport.rotorLossPct/crackedGrainPct` on lot (`crop-completion.ts:1191-1196`); `machine.combineSettings` shape in `engine/state/land-state.ts:59`, bounds in `engine/state/invariants-foundation.ts:324-346` — but no writer (`grep combineSettings` shows only reads) | source-verified |
| Observation / alert | `get_machinery_status` has no `combineSettings` view (`tools/registry/machinery.ts:184-300`); harvest result data echoes settings | source-verified |
| Ledger / NAV settlement | lot value debited by loss and dockage (`crop-completion.ts:1148-1185`); graded sale prices settled lot (`engine/market-sale-paths.ts`) | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| `COMBINE_SETTING_WINDOWS` read from persisted configuration | `engine/machinery.ts#COMBINE_SETTING_WINDOWS:1033-1039` is a frozen TS constant (concave 4–20, fan 600–1200, speed ≤8); no state/config read | source-verified | Effective | **FAIL (F-06)** |
| Too-fast speed / out-of-window concave/fan become measured bushels lost | `harvest.ts#combineLossFromSettings:189-239` (speed>7 `:212-218`, concave>20 `:203-205`, fan<600 `:206-210`); applied at `crop-completion.ts:995-999,1155-1160` | source-verified | Effective | PASS |
| Settings observable through status tools | `get_machinery_status` view lacks settings; only work-order data echoes them | source-verified | Observable | **FAIL (F-06)** |
| Caller cannot submit uncalibrated setting treated as calibrated | tool bound 0–30 / 400–1500 / 2–12 (`registry-work-order-harvest.ts:181-219`), looser than published 4–20 / 600–1200 / ≤8; loss is always priced, so no false "calibrated" credit, but the published window is not the gate | source-verified | Reachable | PARTIAL (F-06) |
| `checkMachineConfigure` rejects header on non-combine | no such check (`machinery.ts:463-524`; `registry-work-order-activation.ts:852-869`) | source-verified | Effective | **FAIL (F-04)** |
| `combineRotorLossPct` / `crackedGrainDockPct` consumed by live handler | `machinery-system.ts:785,789` inside `applyCombineLoss`; but that pass skips lots with `combineLossApplied` (`:796`), and all crop-completion harvest lots set the flag (`crop-completion.ts:1162`) | source-verified | Executed | PARTIAL — helpers are called, but the tick debit is bypassed for standard harvest lots (F-06). |
| `combineSettingsInBounds` has live caller | `grep` shows definition only (`harvest.ts:242`) | source-verified | Executed | **FAIL (F-06)** — advisory-only helper. |

## Gate summary
Exposed PASS · Reachable PARTIAL (F-06) · Executed PARTIAL (F-06) · Effective PARTIAL · Observable FAIL (F-06) · Settled PASS · Repeatable PARTIAL.

## Findings
F-04 (High), F-06 (Medium). See `findings-and-fixes.md`.
