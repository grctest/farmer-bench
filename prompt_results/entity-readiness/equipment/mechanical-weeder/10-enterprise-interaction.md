# Stage 10 — Interaction with the crop and enterprise served (weed seedbank, resistance treadmill, yield)

**Stage verdict: Fully functional (resistance modeling is derived, not a mutated persisted field — Low note).** **Evidence class: source-verified.** No runtime probe was performed.

**Run frame:** seed `'MW-AUDIT-7'`, `standard`, default opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| Cultivation reduces persisted weed pressure and seedbank | Pass | `applyFieldOperationCompletion` `order.operation === 'weed'` writes `weedSeedbank: mechanicalSeedbankAfter(prior, decision.efficacy × timing.efficacyFactor × efficacyShare, false)` (`engine/crop-operations.ts#applyFieldOperationCompletion` lines 1672–1829); `mechanicalSeedbankAfter` multiplies by `1 − 0.5×efficacy` (`application-constraints.ts` line 1072) | source-verified |
| Failed pass spreads seed / damages stand | Pass | `decision.allowed === false` writes `seedbank×1.05+0.02` and `sprayDamage` with notice `WEED_TOOL_REJECTED` (`crop-operations.ts` lines 1751–1812) | source-verified |
| Resistance treadmill moves when chemistry skipped | Pass (derived) | `fieldMoaResistance` subtracts `MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` per completed `weed` order from each spray mode (`engine/agronomy.ts#fieldMoaResistance` lines 623–732, `#MECHANICAL_RESISTANCE_RELIEF_PER_PASS` line 496) and is consumed by `fieldPestQuality` in settlement (line 1713). `weedResistanceForOrder` stamps a persisted `field.weedResistance` for weeder/hoe modes (`crop-operations.ts` lines 151–250) | source-verified |
| Before/after weed pressure + next enabling tool observable | Pass | `observe.ts#FieldObservation` carries `weedStage`, `weedPressure`, `rowCrop`, `rowSpacingM`, `hoeInjuryRisk`, `weedControl.nextEnablingTool` (lines 1169–1179); `observe-alerts.ts#weedManagementAlerts` publishes seedbank/resistance/carryover alerts with `scout_field`/`get_crop_guide` | source-verified |
| Clean field / outside safe window consequential or refused | Pass | Clean field refused `WEED_PRESSURE_BELOW_THRESHOLD`, large weeds `WEED_TOO_LARGE_FOR_MECHANICAL` (`tools/registry-work-order-activation.ts` lines 891–919); closed canopy / low skill / tight rows book bounded injury (`weedPassTimingOutcome`, `crop-operations.ts` lines 1763–1788) | source-verified |
| Effect survives `runTick` into yield settlement | Pass | `advanceWeedSeedbank` gated by `weededRecently` (21-day freshness) in the agronomy tick (`agronomy.ts` lines 1473–1485); `fieldPestQuality` consumes seedbank + derived resistance at harvest completion (lines 1688–1714); `CANONICAL_SYSTEM_ORDER` runs scheduler→agronomy→machinery→finance→scoring (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`) | source-verified |
| Mechanical weeding priced | Pass | `weedCompletionCharges` → `weedPassChargeCents('weeder', acres)` from `WEED_TOOL_ECONOMICS` (weeder 800¢/ac) posted through `settleAgronomyCharges` (`agronomy.ts#weedCompletionCharges` line 776, `#weedChargeOrderTag` line 740); `pestTreatmentChargeCents` is the chemical authority (prompt note) | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `scout_field` (read), `create_work_order` with `operation: 'weed'`, `activate_work_order`, `weed_field` legacy verbs in `fieldWorkToolEntries`; weed resistance caller labels (`moa`, `resistance`, etc.) are echoed in `ignoredArgs` (`crop-operations.ts#WEED_RESISTANCE_CALLER_KEYS`).
- **Registration/availability predicate.** `weed` work-order tools phase `M/A/E`; `scout_field` read-only any phase; `WEED_PRESSURE_BELOW_THRESHOLD` requires `enablingTool: 'scout_field'`.
- **Handler.** `applyFieldOperationCompletion` is the completion seam; `applyCropWorkOrderCompletion` (`engine/crop-completion.ts#applyCropWorkOrderCompletion`) is the sibling for plant/spray/fertilize/harvest; both are called from scheduler completion hooks.
- **Engine mutation.** `field.weedSeedbank`, `field.sprayDamage`, `field.weedResistance` stamped; `workOrders[].status` → complete; resistance derived from work-order history.
- **Scheduler/Night caller.** `createSchedulerSystem` gates completion (`scheduler/index.ts`); Night agronomy `advanceWeedSeedbank` uses `weededRecently`; `settleAgronomyCharges` posts weed charges at end of tick (`agronomy.ts` lines 2213–2225).
- **Persisted state & invariants.** `field.weedSeedbank`, `field.weedResistance`, `field.sprayDamage`, `workOrders[]` with `operation: 'weed'`. `assertFieldChemicalState` bounds weedSeedbank 0..1 and sprayDamage; `assertStateInvariants` checks work-order/effect coupling.
- **Observation/alert.** `WEED_RESISTANCE_STAMPED`, `WEED_PASS_INJURY`, `WEED_TOOL_REJECTED`, `NOTICE-WEED-*` notices with enabling tools (`manage_sprayer clean`, `train_worker`, `manage_work_windows`, `spray_field`).
- **Ledger/NAV settlement.** `weed_pass_order:<id>` once key prevents double-posting treatment charges; growing-crop value and yield reflect the persisted seedbank/quality at harvest; NAV counts the standing crop and any sold lot, not both.
- **Exact source symbols.** `crop-operations.ts#applyFieldOperationCompletion`, `#applyCropWorkOrderCompletion`, `#weedResistanceForOrder`, `#WEED_RESISTANCE_CALLER_KEYS`; `application-constraints.ts#weedToolDecision`, `#weedPassTimingOutcome`, `#mechanicalSeedbankAfter`, `#weedStageFromSeedbank`, `#resistanceStampAfterPass`; `agronomy.ts#fieldMoaResistance`, `#MECHANICAL_RESISTANCE_RELIEF_PER_PASS`, `#weededRecently`, `#weedCompletionCharges`, `#fieldPestQuality`; `pests.ts#pestTreatmentChargeCents`.

## Findings for this stage

**MW-RESISTANCE-PERSISTENCE (Low, historical/resolved-in-effect)** — see [findings-and-fixes.md](findings-and-fixes.md). HOE-01 gates are verified present for hoes; the weeder is unaffected by row-spacing/canopy refusals by design.

Back to [index](README.md).
