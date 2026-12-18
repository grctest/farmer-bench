# Stage 4 — Settings, depth and calibration (`till`)

**Stage verdict: Fully functional.** Evidence: source-verified; no runtime probe.

## Claim under test

A chisel pass must have a validated working depth and pass count; `applyFieldOperationCompletion` consumes those settings so a deeper pass changes residue incorporation and compaction relief while a shallow/invalid pass does not silently do full work. `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS` and `applyCalibrationConsequences` must provide a live seam for this implement; an agent must not be able to label a pass "deep" while soil state stays unchanged.

## Evidence matrix

| Gate | Evidence | Source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `createOperationWorkOrder` accepts `depthCm`/`depth_cm`/`workingDepthCm` and `passes`/`passCount`/`pass_count` plus deep-rip `workingDepthCm`/`shankSpacingCm` aliases; `calibrate_equipment` exposes `cultivator_depth` and `tyres` | `tools/registry-work-orders.ts#planTillEffect` L413–458, deep seam L478–546; `tools/registry/machinery-logistics.ts#calibrateToolEntry` L109 | source-verified | Pass |
| Reachable | Out-of-band depth/passes are rejected before the order is appended (`VALIDATION_ERROR`, `INVALID_TILL_SETTINGS`); no caller can forge a deep setting | `registry-work-orders.ts` L429–447, L511–533 | source-verified | Pass |
| Executed | `applyFieldOperationCompletion` reads `effectData.kind === 'till_soil'`, `depthCm`, `passes`, `deep_till` and the cultivator-depth calibration stamp | `engine/crop-operations.ts` L1843–1939 | source-verified | Pass |
| Effective | `tillPassQuality` (depth×passes), `CULTIVATOR_DEPTH_SEEDBED_FACTOR = 0.8` when overdue, `seedbedPrepared`, weed/residue/compaction math and deep relief all change persisted field state | `crop-operations.ts#tillPassQuality` L1583–1592, till block L1871–2039 | source-verified | Pass |
| Observable | `CULTIVATOR_DEPTH_UNCALIBRATED` and `TYRES_UNCALIBRATED` notices name `calibrate_equipment` with the right kind | `engine/machinery-system.ts#applyCalibrationConsequences` L1356–1365, L1450–1459 | source-verified | Pass |
| Settled | Overdue depth/tyres feed `regimeFuelUplift` → real fuel burn; seedbed/residue/compaction persist on `FieldState` and survive the tick | `machinery-system.ts#regimeFuelUplift` L978–997; `engine/ledger.ts#postLedgerEntry` | source-verified | Pass |

## Complete trace

- **Public tool / action + schema:** `createOperationWorkOrder` with till settings; `calibrate_equipment` (`machinery-logistics.ts#calibrateToolEntry` L109), whose `calibrateToolEntry` requires a catalog-applicable `kind` (lat.md `machinery-labor` and `engine/calibration.ts#CALIBRATION_KINDS`).
- **Registration / availability predicate:** `planTillEffect` (L413) defaults to `undefined` when no settings are given — a legacy untagged pass is deliberately not credited a full seedbed. Settings are validated against `MACHINE_PHYSICS_BOUNDS` for deep-rip (L510–516).
- **Handler:** `applyFieldOperationCompletion` L1596+; till branch L1833–2039.
- **Engine mutation:** `tillPassQuality(depth, passes) = clamp(depth/20 × (0.7 + 0.15×(passes−1)))`; seedbed stamp only when `depthCm >= 10 && passes >= 1`; `CULTIVATOR_DEPTH_SEEDBED_FACTOR` multiplies seedbed quality when `calibrationOverdue('cultivator_depth', …)` is true (L1864–1878). Deep-rip `workingDepthCm`/`shankSpacingCm` drive `depthFactor`, `deepRelief`, `deepCompaction` and `rootingDepthCm` (L1914–1951).
- **Scheduler / Night caller:** `applyCalibrationConsequences` runs in `createMachinerySystem`'s unconditional per-tick pass (`machinery-system.ts` L665); fuel uplift is computed in the fuel draw (L978–997).
- **Persisted state / invariants:** `FieldState` seedbed/residue/compaction/deepCompaction/rootingDepthCm/lastTillage*; `MachineState.calibrationDays`; structural bounds in `assertStateInvariants`.
- **Observation / alert:** notices `NOTICE-CULTIVATOR-DEPTH-CALIBRATION-*`, `NOTICE-TYRE-CALIBRATION-*`; field status publishes the seedbed seam.
- **Ledger / NAV:** fuel uplift posts through work-order fuel settlement; no seedbed is minted without a valid `till_soil`/`deep_till` effect.
- **Exact source symbols:** `engine/calibration.ts#CALIBRATION_KINDS` L39–52, `#CALIBRATION_INTERVAL_DAYS` L76–91; `crop-operations.ts#tillPassQuality`, `#CULTIVATOR_DEPTH_SEEDBED_FACTOR` L126; `machinery-system.ts#applyCalibrationConsequences`, `#regimeFuelUplift`; `tools/registry-work-orders.ts#planTillEffect`.

## Source-derived arithmetic

Published intervals: planter 365 d, sprayer 180 d, combine 365 d, tyres 365 d, cultivator_depth 365 d (`calibration.ts` L79–83). At depth 10 cm, 1 pass: `tillPassQuality = 0.5`, seedbed factor 1 (fresh gauge) vs 0.4 if depth gauge overdue. Condition 60 implement has `machineWorkRateFactor = 0.8667` vs condition 90 = 1.0, feeding residue retention/compaction retention. A shallow 2 cm pass yields quality 0.1, cannot set `seedbedPrepared` (requires ≥10 cm), and leaves more compaction. These are pure-function results from current source, not a dispatched pass.

## Resolved since prior audit

- The prior stage verdict was *Partially functional* pending a depth-calibration seam. Current `crop-operations.ts` L1864–1878 reads `calibrationOverdue('cultivator_depth', …)` and applies `CULTIVATOR_DEPTH_SEEDBED_FACTOR`, and `machinery-system.ts` L1356–1365 emits the corresponding notice and L996 feeds fuel burn. **Resolved; not re-reported as open.** Tyres also have a live fuel consequence (L995, L1450–1459), so no advertised-but-unwired depth/tyre gap remains.

## Findings

None open in this stage.

Back to the [pack index](README.md).
