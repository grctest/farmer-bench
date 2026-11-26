# Stage 6 — Planting calendar: right, too early, too late

The May 15–Jun 20 window, day-170 final deadline, 0.7 void factor, 10 °C soil gate, early/late slopes and replant economics are all live and consumed; the window itself is published only in catalog JSON, not in `get_crop_guide`.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `PLANTING_SLOPES` dry_bean optimum ~late May (Jan day 150), early 0.003/late 0.007, 10 °C | source-verified + committed-artifact | PASS | `timing-curves.ts:99-106,138-153`; `dry_bean.json:11-43` |
| `soilTemperatureGate`/`calibratedPlantingSoilTempGate` consumed | source-verified | PASS | `timing-curves.ts:179-191,335+`; `crop-zones.ts:328-330` |
| `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR=0.7`, `FINAL_PLANTING_DAYS dry_bean=170` | source-verified | PASS | `timing-curves.ts:721-758,782-795`; `crop-completion.ts:508-513` |
| Too-early cold soil → crusting/stand kill/replant cost | source-verified | PASS | `timing-curves.ts:194-208,363+,425+,652-711`; `crop-zones.ts:1287-1309` |
| Replant work order rebinds seed/labour/machine | source-verified | PASS | `registry-work-order-planting.ts:459-490,1142-1293` |
| Insurance prevented-planting uses same calendar | source-verified | PASS | `insurance.ts`/`programs.ts` read `FINAL_PLANTING_DAYS`; `work-order-planning.ts:14` |
| Agent can read the window/deadline from `get_crop_guide` | source-verified | **FAIL (DB-05)** | `observability.ts:777-879` |

## Full trace

- **Public tool/action + exact schema.** `plant_field` (field_work, phase `*`) requires `field_id`, crop, `seed_units`; accepts `machine_id`, `operator`, `trafficOverride`, `finalPlantingOverride`, `replant`, `seedPlateId`, `meterSetting`, `seedLotId` (`registry.ts:262-276`; `registry-work-order-planting.ts:459-490`). `get_crop_guide` accepts crop alias but returns no window.
- **Registration/availability predicate.** Single `plant_field` registration (`field-work.ts:90-116`); no livestock prerequisite; work order binds resources or stays `QUEUED` with `enablingTool`.
- **Handler.** `createPlantingWorkOrder` converts calendar window to run day via `cropCalendarWindow`/`janDayOfYearFromRunDay`, computes population factor against 105,000 seeds/ac, emits warnings for `past_final_planting` and rotation interval, consumes seed only when bound (`registry-work-order-planting.ts:80-89,591-700`). `finalPlantingCoverage` is applied at settlement (`crop-completion.ts:508-513`).
- **Engine mutation.** Bound planting writes `field.cropStand` with `baseTempC=10`, `upperTempC=30`, `gddTarget=1100`, population/stage, `fieldHistory` entry at harvest; seed inventory decremented, ledger seed expense posted.
- **Scheduler/Night caller.** `createSchedulerSystem` executes the order and posts fuel/wear (`systems.ts:166`); Night carry-over preserves resumable orders (`carry-over.ts#autoResumeDecision`).
- **Persisted state + invariants.** Work orders, `field.cropStand`, seed inventory, next tick reads all survive; `assertStateInvariants` checks seed reservation and safe quantities (`invariants.ts:557-562,975`).
- **Observation/alert.** `get_field_status` publishes soil temp, stand stage, crust/replant flags; `buildObservation` surfaces proposed orders and enabling tools; `get_crop_guide` does not publish the window (DB-05).
- **Ledger/NAV settlement.** Seed expense posts at activation (`crop-nutrients`/`registry-work-order-planting.ts:336-370`); void factor 0.7 multiplies the graded lot value factor at harvest (`crop-completion.ts:508-513`).
- **Exact source symbols.** `engine/timing-curves.ts#PLANTING_SLOPES#plantingDateYieldFactor#soilTemperatureGate#calibratedPlantingSoilTempGate#crustingStandFactor#crustingEmergenceLossFraction#replantTriggered#replantEconomics#finalPlantingCoverage#FINAL_PLANTING_VOID_FACTOR#FINAL_PLANTING_DAYS`, `engine/crop-completion.ts#applyPlantCompletion`, `tools/registry-work-order-planting.ts#createPlantingWorkOrder#collectPlantingWarnings#isBoundWorkOrder`.
- **Evidence class.** Engine wiring: source-verified. Window dates: committed-artifact. Runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed/Effective/Settled/Repeatable PASS; Observable **PARTIAL** (DB-05).

## Stage verdict

**Fully functional at the engine level; partially functional at the agent-discovery level.** The calendar is real and consequential but the agent cannot read it from the crop guide.
