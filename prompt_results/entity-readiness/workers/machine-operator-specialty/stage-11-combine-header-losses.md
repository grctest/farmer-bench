# Stage 11 — Combine setup, header scope and harvest losses

**Question:** Does a harvest order require a header whose crop scope covers the standing crop and a combine configured within concave/fan/ground-speed windows, are `headerCoversCrop` and the setting windows consumed at execution, does a mismatch/out-of-window setting create real loss persisted on the lot, and does operator skill or fatigue modulate the loss rather than the settings being cosmetic?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Header crop scope required | `machinery.ts#headerCoversCrop` (984); consumed by `machine-capability.ts:95/545/946`, `registry/machinery-configure.ts:330`, `registry-work-order-activation.ts:1422`, `hire-contractor.ts:894/909` | source-verified |
| Mismatch is a real loss + refusal | `harvest.ts#headerMismatchOutcome` (453) 18% field loss + 5% dockage, `HEADER_MISMATCH_LOSS_PCT`; `crop-operations.md` notes booking-time refusal | source-verified |
| Combine setting windows | `machinery.ts#COMBINE_SETTING_WINDOWS` (1703): concave 4–20 mm, fan 600–1200 rpm, ground speed ≤8 kph; `#combineRotorLossPct` (1724), `#crackedGrainDockPct` (1753) | source-verified |
| Settings consumed at execution | `crop-completion-harvest.ts:1047–1071` calls `combineLossFromSettings` and folds `rotorLossPct`/`dockageCentsPerBu` into the lot; `machinery-system.ts#applyCombineLoss` (1498, 1559) Night pass | source-verified |
| Once-only loss stamp | `harvest.ts#hasCombineLossApplied` (42) used at `machinery-system.ts:1570` | source-verified |
| Setting bounds at binding | `registry-work-order-activation.ts:944–960` `COMBINE_SETTINGS_OUT_OF_BOUNDS`; `registry-work-order-harvest.ts#parseHarvestSettingFields` | source-verified |
| Operator skill/fatigue modulation | `workforce.ts#workerSkillFactor` (1190) folded into `settledValueFactor` at `crop-completion-harvest.ts:1379` — modulates value, not loss percentage | source-verified |
| Contractor header gate | `hire-contractor.ts:885–922` refuses explicit non-scoped header; falls back to a scoped header | source-verified |

## Complete trace

- **Public tool/action + schema:** `harvest_field` / `create_harvest_work_order` with `headerId`, `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`; `configure_machine`, `hire_contractor`.
- **Registration / availability:** harvest tools in `field-work` group orders 18–19; work-order variants in `registry-work-order-harvest.ts`.
- **Handler:** `createHarvestWorkOrder`, `activateOperationWorkOrder`, `applyCropWorkOrderCompletion`.
- **Engine mutation:** crop lot quantity/grade/value with rotor loss, cracked-grain dockage, header-mismatch loss, `hasCombineLossApplied` stamp.
- **Scheduler/Night caller:** `createSchedulerSystem` completion; `createMachinerySystem#applyCombineLoss`.
- **Persisted state/invariants:** lot fields carry loss/dockage; `assertStateInvariants` validates lots; harvest summaries keyed `fieldId:cropId:yearIndex`.
- **Observation/alert:** `harvestExplainView` field `explain.qualitySplit` reports field-side harvest loss; machine planner cards; `get_crop_guide`.
- **Ledger/NAV:** lot book value reduced by loss; sale outlets price the persisted lot via `settledLotPriceCents`.
- **Exact source symbols:** `headerCoversCrop`, `headerMismatchOutcome`, `COMBINE_SETTING_WINDOWS`, `combineLossFromSettings`, `crackedGrainDockPct`, `hasCombineLossApplied`, `workerSkillFactor`, `parseHarvestSettingFields`.

## Assessment

**Pass.** Header scope and combine windows are enforced at booking/activation and consumed at settlement with a once-only persisted loss; operator skill/fatigue adjust settled value. This is one of the resolved post-remediation items and remains live in current source. Not runtime-probed.
