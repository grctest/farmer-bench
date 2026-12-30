# Stage 4 — Settings, depth and calibration

**Stage verdict: Partially functional** — depth/passes and the cultivator-depth
calibration consequence are live; the calibration fuel uplift is only partly
wired (finding **CH12-001**).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Depth / pass schema | `start_work_order` schema (`tools/registry/scheduler.ts:353-369`) | `depthCm` 0.1–20, `passes` 1–3; aliases `depth_cm`, `workingDepthCm`, `passCount` | source-verified |
| Engine validation | `planTillEffect` (`tools/registry-work-orders.ts:424-460`) | rejects depth ≤0 or >20 and non-integer passes outside 1–3 with `VALIDATION_ERROR`; stores `{kind: 'till_soil', depthCm, passes}` | source-verified |
| Consumer | `applyFieldOperationCompletion` till branch (`engine/crop-operations.ts:1878-1950`) | reads `tillEffect.depthCm` / `passes`; defaults 10 cm / 1 pass for legacy orders with no effect | source-verified |
| Seedbed / residue / compaction | `tillPassQuality`, `tillagePolicyFor`, `residueRetention`, `compactionRetention` | deeper/deeper-pass raises `seedbedQuality`; residue retention falls and compaction relief rises; worn condition raises both retentions | source-verified |
| Calibration kinds / intervals | `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS` (`engine/calibration.ts`) | `cultivator_depth` is a kind with a 365-day interval (planter 365, sprayer 180, combine 365, tyres 365) | source-verified |
| Calibration consumer | `applyCalibrationConsequences` (`engine/machinery-system.ts`) + `applyFieldOperationCompletion` | overdue `cultivator_depth` multiplies `seedbedQuality` by `CULTIVATOR_DEPTH_SEEDBED_FACTOR` 0.8 and emits `CULTIVATOR_DEPTH_UNCALIBRATED` | source-verified |
| Calibration tool | `calibrate_equipment` (`tools/registry/machinery-logistics.ts:127`) | tillage maps to `cultivator_depth`; stamps the calibration day on the **tractor** (`machine.calibrationDays`), not on the attached plow | source-verified |
| Fuel uplift | `calibrationFuelUpliftPct` (`engine/calibration.ts`), `regimeFuelUplift` (`engine/machinery-system.ts:1046`) | `cultivator_depth` overdue adds 3 % fuel uplift only where the implement is passed; the machinery tick does not pass the implement | source-verified |
| Acceptance | `equipment-chisel-plow-12ft.test.ts` | depth 0 / 25 and passes 4 rejected; 20 cm × 2 passes changes more soil than 5 cm × 1 pass | committed-artifact |

## End-to-end trace

1. **Exposed** — `start_work_order` admits `depthCm` and `passes` with engine
   ranges; `calibrate_equipment` with `kind: 'cultivator_depth'` is
   provider-visible in `machineryToolEntries`. `get_machinery_status` projects
   calibration stamps as due/overdue.
2. **Reachable** — the agent can read `field.residueKgHa`, compaction and the
   calibration projection, then create a till order at e.g. 18 cm / 2 passes.
   Calibration is optional but advertised; it costs worker hours.
3. **Executed** — the handler validates the numbers and embeds them in the
   order. The scheduler progresses the order to `complete`, then calls
   `applyFieldOperationCompletion` with the order's effect data. The same
   function resolves the attached plow via `configuredAttachmentId` or
   `attachmentId`, then reads that plow's calibration stamp.
4. **Effective** — with a fresh (100) plow, `conditionFactor = 1`:
   - 5 cm / 1 pass: `seedbedQuality ≈ 0.5`, residue retention ≈ 0.45,
     compaction retention ≈ 0.625.
   - 20 cm / 2 passes: `seedbedQuality = 1`, residue retention ≈ 0.40,
     compaction retention ≈ 0.55.
   A plow at condition 60 has `conditionFactor ≈ 0.867`, so both retentions
   rise and the same pass leaves more residue and more compaction than a
   condition-90 plow. An overdue/missing `cultivator_depth` stamp multiplies
   seedbed quality by 0.8 and emits the uncalibrated alert. The plow's own
   condition also scales the scheduler's progress (`machineWorkRateFactor`).
5. **Observable** — `CULTIVATOR_DEPTH_UNCALIBRATED` is posted once per order
   with an enabling `calibrate_equipment` hint; the field projection exposes
   the resulting residue and compaction.
6. **Settled** — the soil mutation is persisted in `state.fields` and consumed
   by the agronomy tick (`tillagePolicySettlement`), the next planting pass and
   the observation. No ledger entry is created by the completion itself.
7. **Repeatable** — calibration stamps persist for the calendar interval and
   are read again on the next pass; an uncalibrated second year re-triggers the
   penalty after 365 days.

## Notes and gaps

- **CH12-001 (Medium)** — `regimeFuelUplift` is called with the implement in
  `workOrderFuelBurnL` (`engine/scheduler/index.ts:2574`) but **without** the
  implement in the machinery tick's tank draw
  (`engine/machinery-system.ts:409-417`). The `cultivator_depth`/`tyres`
  overdue uplift therefore does not reduce the tractor's `fuelTankL` on the
  tick; it only affects the priced `fuelCents` path for tankless machines.
  For the chisel/tractor pair (tractor has a 250 L tank) the advertised fuel
  consequence is effectively dead.
- A till order with neither `depthCm` nor `passes` is accepted and runs at the
  legacy default 10 cm / 1 pass with `seedbedQuality = 0`; the agent cannot
  "label" a deeper pass without the numbers, but can omit settings and still
  get a basic pass. No way was found to claim 20 cm while achieving less than
  the 20 cm effect.
- `calibrate_equipment` stamps `machine.calibrationDays` on the machine passed
  by the agent. A chisel calibration stored on the plow is read by
  `applyFieldOperationCompletion` and `workOrderFuelBurnL`, but the ordinary
  flow is to calibrate the tractor; the engine accepts either. This is
  workable but the stamp target is not documented at the tool boundary.
