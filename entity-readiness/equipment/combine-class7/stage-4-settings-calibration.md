# Stage 4 — Settings and calibration: best and worst

**Stage verdict:** Partially functional, trending Not functional for the *advertised* model. The pure math helpers are correct and `calibrate_equipment` persists state, but the settlement branch that consumes them is dead on the live harvest path (`CC7-001`), and dockage is never charged (`CC7-007`). All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `COMBINE_SETTING_WINDOWS` concave 4–20 mm, fan 600–1200 rpm, speed ≤8 kph | `engine/machinery.ts#COMBINE_SETTING_WINDOWS:1033-1039`, `#COMBINE_ROTOR_LOSS_BASE_PCT:1042` | `source-verified` | Exposed | Pass — constants exist and are exported through the public engine barrel |
| `combineRotorLossPct`: +1 pt per out-of-window concave/fan, +1.5 pt per kph over 8, cap 12% | `engine/machinery.ts#combineRotorLossPct:1054-1080` | `source-verified` | Effective | Pass as pure math (returns a 0..1 share; base 2/100) |
| `crackedGrainDockPct` capped at 4% | `engine/machinery.ts#crackedGrainDockPct:1083-1099` | `source-verified` | Effective | Pass as pure math |
| `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS`, combine = 365 | `engine/calibration.ts# CALIBRATION_KINDS:35-40`, `#CALIBRATION_INTERVAL_DAYS:56-63` (combine 365), `#calibrationOverdue:202-230` | `source-verified` | Exposed | Pass |
| `calibrate_equipment` stamps the combine debit and clears the base loss in the settlement branch | `tools/registry/machinery-logistics.ts#calibrateToolEntry:41-179` (stamp `:143-154`); `engine/machinery-system.ts#applyCombineLoss:736-824` (`combineOverdue` `:778-782`; `lossPct = combineOverdue ? rawLoss : max(0, rawLoss − 2/100)` `:785-788`) | `source-verified` | Executed / Effective | **Fail on live path** — `applyCombineLoss` skips lots with `combineLossApplied === true` (`:796`) and the live lot from `engine/crop-completion.ts:1152-1162` is stamped true. `CC7-001` (High) |
| Live settings loss model | `engine/harvest.ts#combineLossFromSettings:189-239`; caller `engine/crop-completion.ts:995-999,1148,1191-1195` | `source-verified` | Effective | Partial — thresholds differ (speed>7, fan<600/>1300, concave>20/<3, sieve), no base loss, no calibration; `dockageCentsPerBu` computed but never charged (`:203-238` search shows only `:999` and `:1148` used). `CC7-007` |
| A too-fast pass visibly lowers graded bushels | `engine/crop-completion.ts:999` (`combineQuantityFactor = 1 − rotorLossPct/100`) feeds `harvestToInventory` quantity `:1155-1160`; `registry-work-order-harvest.ts:181-203` admits speed up to 12 | `source-verified` | Observable / Effective | Pass — speed 12 yields `(12−7)×0.9 + (12−10)×1.2 = 6.9%` rotor loss via the live model |
| Stale 365-day calibration | `calibrationOverdue` (`engine/calibration.ts:202-230`) is called by `applyCombineLoss:778` and `regimeFuelUplift` (`machinery-system.ts:471-478`); overdue combine adds 5% fuel uplift (`calibration.ts:189-190,263-268`) | `source-verified` | Effective | Partial — fuel uplift is live; graded-bushel effect is killed by `CC7-001` |

## Full end-to-end trace

- **Public tool / exact schema:** `calibrate_equipment` (`action: calibrate`, `phase: M/A/E`, generated closed schema keys `machineId`/`machine_id`, `kind`, `workerId`/`worker_id`/`operatorId`/`operator`; `tools/input-schema-fallbacks.json#calibrate_equipment`); `harvest_field` accepts the five settings with aliases.
- **Registration / availability predicate:** `calibrateToolEntry` spliced once at `tools/registry/machinery.ts:841`; `TOOL_REGISTRY` uniqueness at `tools/registry.ts:432-441`; no phase/state gate beyond M/A/E. Harvest tool entries from `tools/registry-work-orders.ts`.
- **Handler:** `calibrateToolEntry.invoke` (`tools/registry/machinery-logistics.ts:50-177`) validates `CALIBRATION_KINDS`, consumes `CALIBRATION_WORKER_HOURS.combine = 2` through `updateWorkerDay`, stamps `calibrationDays.combine = dayOrdinal(...)` (`:143-149`).
- **Engine mutation:** `machine.calibrationDays[kind]` persisted; `order.effectData` carries settings from `registry-work-order-harvest.ts:220-231`; `applyCombineLoss` would rewrite the lot's `quantity`/`valueCents` and add `combineLossApplied: true` (`machinery-system.ts:791-808`) — **not reached** for live lots.
- **Scheduler / Night caller:** `applyCalibrationConsequences` (`machinery-system.ts:620-716`) handles spray/plant/tyres only — no combine branch; `applyCombineLoss` runs every tick at `:298`; fuel uplift via `regimeFuelUplift:465-490`.
- **Persisted state + invariants:** `machine.calibrationDays`, `order.effectData`, `inventory` lot with `combineLossApplied` (`engine/harvest.ts:11-19`, `:469-471`); invariants check lot quantity/value (`invariants.ts:892-895`).
- **Observation / alert:** `NOTICE-COMBINE-LOSS` (`machinery-system.ts:809-821`) is never emitted on the live path because of the skip; `COMBINE_SETTINGS_LOSS` readout is therefore absent even when a fast pass costs bushels via the alternate model. `get_machinery_status` exposes `calibrationDays` (`tools/registry/machinery.ts:288`).
- **Ledger / NAV settlement:** graded lots feed `sell_spot`/elevator settlement; rotor loss reduces quantity, cracked grade downgrade at `cracked > 0.08` (`crop-completion.ts:1148`) reduces value; dockage cents are not booked (`CC7-007`).
- **Callers / rollback / duplicates / units:** `calibrationOverdue` has four live callers; `combineRotorLossPct`/`crackedGrainDockPct` have exactly one caller (`applyCombineLoss`) which is short-circuited; no duplicate registration; settings are caller-supplied but bounded and economics are state-derived.

## Finding references

- `CC7-001` — `combineLossApplied: true` stamping disables the advertised settings/calibration settlement branch (High).
- `CC7-007` — cracked-grain dockage never charged; 4% cap and `dockageCentsPerBu` dead (Medium).
- `CC7-003` — inverted cold-start readout in status (High; stages 1/8/11).
