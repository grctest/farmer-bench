# 10. Interaction with the crop and enterprise served

## Scope anchor

Mechanical weeding earns its keep by cutting the weed seedbank without selecting
for herbicide resistance. Verify `applyFieldOperationCompletion` /
`applyCropWorkOrderCompletion` reduce persisted weed pressure and seedbank, that
the resistance treadmill moves when chemical control is skipped, that
`buildObservation` reports before/after weed pressure and the next enabling tool,
that weeding a clean field or outside the crop-safe window is consequential or
refused, and that the effect survives `runTick` into yield settlement.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Weed completion | `engine/crop-operations.ts#applyFieldOperationCompletion` (line 1645) → `order.operation === 'weed'` branch (1721) | Resolves the tool from persisted bindings (`weedToolForOrder`), stage `weedStageFromSeedbank(seedbank ?? 0.15)`, decision `weedToolDecision`, timing `weedPassTimingOutcome`, resistance `weedResistanceForOrder`. Success writes `weedSeedbank = mechanicalSeedbankAfter(seedbank, efficacy × timing.efficacyFactor × efficacyShare)`; failure writes a seed-spreading seedbank increase and stand `sprayDamage`. | source-verified |
| Seedbank math | `engine/application-constraints.ts#mechanicalSeedbankAfter` (line 1091), `#weedStageFromSeedbank` (line 902), `#weedToolDecision` (line 931) | Success: seedbank × (1 − 0.5 × efficacy). Failure (large weeds or hoe on broadcast): seedbank ×1.05 + 0.02. Small/medium/large thresholds via `WEED_STAGE_SMALL_MAX` / `WEED_STAGE_MEDIUM_MAX`. | source-verified |
| Ladder/crop safety | `weedToolDecision`; activation gates (registry-work-order-activation.ts lines 907-1000) | `HOE_NON_ROW_CROP` (hoe on a non-row crop), `ROW_SPACING_MISMATCH` (<0.3 m), `CANOPY_CLOSED` (hare at late canopy), `WEED_TOO_LARGE_FOR_MECHANICAL` (stage large), `WEED_PRESSURE_BELOW_THRESHOLD` (seedbank < 0.1, `enablingTool: scout_field`). | source-verified |
| Late pass consequence | `weedPassTimingOutcome` (line 1065) + completion branch | Late canopy cuts efficacy (`0.75` or `0.6`), adds `sprayDamage` injury up to 0.15 and posts `WEED_PASS_INJURY` (`enablingTool: train_worker` or `manage_work_windows`). There is no hard crop-safe-window refusal for a weeder, only these priced penalties. | source-verified |
| Resistance treadmill | `engine/agronomy.ts#fieldMoaResistanceDetail` (line 645), `MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` (line 500); `engine/crop-operations.ts#weedResistanceForOrder` (line 184) | Per-mode spray resistance is computed from completed orders; each completed `weed` order reduces every mode's resistance by 0.1 (bounded ≥0), so cultivation replaces chemical selection pressure. Mechanical passes also persist `field.weedResistance` (factor/mode/streak/orderId) on the field; repeated same-mode passes accrue, a rotated mode resets, and an uncleaned shared implement carries resistance across fields (`crossFieldResistanceUplift`, cap 0.3). | source-verified |
| Observation before/after | `engine/observe-views.ts` `weedRisk` (5470-5519), `weedStage`/`weedPressure`/`weedControl` (5564-5590); `engine/observe-alerts.ts` lines 2858-2920 | `weedRisk` publishes seedbank, stage, resistance, carryover, 3-season projection and alerts (`WEED_SEEDBANK_HIGH`, `WEED_RESISTANCE_LIMIT`). `weedControl.nextEnablingTool = start_work_order` is published only when a seedbank exists (F-01). | source-verified |
| Yield settlement | `engine/yield.ts#soilMemoryYieldFactor` (line 384); `engine/agronomy.ts` line 1869 | Harvest yield factor includes `1 − 0.15 × clamp01(weedSeedbank)` plus carryover/stratification/erosion; invoked in the agronomy settlement path that runs under `runTick`, so a low seedbank persists into yield. | source-verified |
| Field history across years | `field.weedSeedbank` is persisted state; `field.weedResistance` persisted; `fieldMoaResistance` reads completed work orders across years (`priorYearSpraysByMode`) | State survives tick/phase/year boundaries and invariant checks (`invariants.ts` lines 750-789 validate seedbank and resistance stamp bounds). | source-verified |

## End-to-end trace

`start_work_order(weed)` (gates above) → `runScheduler`/`advanceWorkOrder` →
completion `applyFieldOperationCompletion` → `mechanicalSeedbankAfter` +
`sprayDamage` + `weedResistance` stamp + notices → observation next tick →
agronomy yield (`soilMemoryYieldFactor`) → `scoreFarmRun` NAV.

## Verdict

**Partially functional (source-verified)**: the settlement and resistance
treadmill work; the observation next-tool/stage is hidden until a seedbank is
persisted (F-01).

## Related findings

- F-01 (Medium): opening observation omits `weedStage`/`weedPressure`/`weedControl`.
- `WEED-01` and `HOE-01` from the prompt's caveats: current source has the
  `field.weedResistance` stamp and `HOE_NON_ROW_CROP`/`ROW_SPACING_MISMATCH`/
  `CANOPY_CLOSED` gates, so they appear resolved; they are not re-reported.
