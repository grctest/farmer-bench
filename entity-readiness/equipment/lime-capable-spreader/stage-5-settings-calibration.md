# Stage 5 — Settings and calibration: best and worst

**Stage verdict:** Partially functional (`LCS-013`, `LCS-014`). All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| No bogus spreader calibration interval | `engine/calibration.ts#CALIBRATION_KINDS:29-34` = planter/sprayer/combine/tyres; `#CALIBRATION_INTERVAL_DAYS:51-56` = 365/180/365/365; no spreader kind | `source-verified` | Exposed | Pass — a spreader cannot be marked overdue by a nonexistent interval |
| `calibrate_equipment` validates kind and stamps persisted day | `tools/registry/machinery-logistics.ts#calibrateToolEntry:41-179` (`CALIBRATION_KINDS.includes` at `:77-89`, stamp at `:143-149`, `nextDueDay` `:152-175`); worker-hours through `updateWorkerDay` (`:128-141`) | `source-verified` | Executed / Effective | Pass — unknown kind refused; tyre calibration available for the tractor/spreader seam |
| `applyCalibrationConsequences` changes state for genuine breaches | `engine/machinery-system.ts#applyCalibrationConsequences:620-716`: sprayer over-apply posts `crop_protection`/`cash` waste (`:660-677`), planter notice (`:690-702`), tyre notice + fuel uplift via `regimeFuelUplift:465-490` | `source-verified` | Effective | Pass for sprayer/planter/tyres; **no** lime/spread-width branch (see below) |
| Spread width / rate / tyre pressure checked where exposed | `configure_machine` validates `implementWeightKg` and `tyrePressureKpa` bounds (`machinery-configure.ts:249-313`); catalog `working_width_m = 12.2` is published in `get_machinery_status` only through `equipmentId`, not a width field | `source-verified` | Observable | Partial — width is catalog truth but not surfaced as a checked spread setting in the work order |
| Mis-set lime rate or overlap visible before tonnage consumed | `createLimeWorkOrder` validates only `0 < rate ≤ 10 t/ac` (`registry-work-order-lime.ts:50-69`); no width/overlap/rate-tolerance notice is emitted; `applyLime` (`soil.ts:672-681`) applies the rate at completion; a wrong rate appears only as a pH shortfall | `source-verified` | Observable | **Fail — `LCS-013`** (no pre-consumption rate/overlap disclosure) |
| Status cold-start readout matches the engine risk | `tools/registry/machinery.ts:279-281` uses `coldStartFailureRisk(machine.winterDiesel !== true, freezing)` — the inverse of the persisted flag; engine uses `machine.winterDiesel === true` (`machinery-system.ts:184`) | `source-verified` | Observable | **Fail — `LCS-014`** (winter-diesel machine shown at risk, summer-diesel machine shown safe when freezing) |

## Full end-to-end trace

- **Public tool / action + exact schema:** `calibrate_equipment` (`action calibrate`, `M/A/E`; generated schema admits `machineId`, `kind`, `workerId`/`worker_id`); `configure_machine` (`tyrePressureKpa`, `implementWeightKg`); `apply_lime` (`tonsPerAcre`); `get_machinery_status` (read). All via generated closed schemas except `lay_up_machine` (hand-written).
- **Registration / availability predicate:** `calibrateToolEntry` spread at `tools/registry/machinery.ts:841`; `configureMachineToolEntry` at `:679`; single entries, provider-visible, M/A/E.
- **Handler:** `machinery-logistics.ts#calibrateToolEntry:50-177`; `machinery-configure.ts#configureMachineToolEntry:28-423`; `createLimeWorkOrder:20-188`.
- **Engine mutation:** `machine.calibrationDays[kind]` stamped (`machinery-logistics.ts:143-149`); `machine.configure.tyrePressureKpa` stamped (`machinery-configure.ts:297-312,329`); waste ledger post (`machinery-system.ts:660-677`); no mutation for lime rate tolerance.
- **Scheduler / Night caller:** `applyCalibrationConsequences` is called from `createMachinerySystem.run` at `machinery-system.ts:297` on every tick; `regimeFuelUplift` feeds fuel burn at `:193-202`.
- **Persisted state + invariants:** `machine.calibrationDays`, `machine.configure.tyrePressureKpa`/`implementWeightKg`, `field.soil.ph`; invariants `state/invariants-foundation.ts` bounds and `state/invariants.ts:475-535`.
- **Observation / alert:** `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED` notices (`machinery-system.ts:679-713`); `CALIBRATION_STATUS` notice (`:334-352`); `get_machinery_status.calibrationDays` (`machinery.ts:288`).
- **Ledger / NAV settlement:** sprayer waste posts `crop_protection` debit / `cash` credit (`:660-677`); calibration has no direct NAV bucket; tyre uplift raises fuel cost via `postWorkOrderCosts`.
- **Exact source symbols / evidence class:** all `source-verified`; no runtime probe.
- **Callers / rollback / duplicates / economics:** `CALIBRATION_KINDS` consumed by both tool validation and consequence logic; rejected kind/worker returns unchanged state; no caller-controlled calibration price.

## Finding references

- `LCS-013` — no pre-consumption lime rate/overlap disclosure (Low).
- `LCS-014` — inverted cold-start status readout (Medium).
