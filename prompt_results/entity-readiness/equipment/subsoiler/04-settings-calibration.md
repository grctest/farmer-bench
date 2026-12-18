# Stage 4: Settings, depth and calibration

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe. (The *effect* of the settings on soil is live; whether condition modulates that effect is the separate High finding SUB-CONDITION-RELIEF, stage 9.)

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `start_work_order` accepts `deepDepthCm`/`deepDepthIn`/`deepDepthMm` and `shankSpacingCm`; `calibrate_equipment` exposes `cultivator_depth` / `tyres` |
| Reachable | PASS | settings validated against `MACHINE_PHYSICS_BOUNDS`; calibration tool admits tillage kind |
| Executed | PASS | `planDeepTillEffect` → `deep_till` effectData; `applyFieldOperationCompletion` consumes it |
| Effective | PASS | depth/spacing change `deepCompaction` / `rootingDepthCm` and draft fuel; overdue depth/tyre calibration changes fuel and notices |
| Observable and recoverable | PASS | pre-work quote and notices name `calibrate_equipment`; `INVALID_TILL_SETTINGS` gives bounds |
| Settled and durable | PASS | settings persisted on the order's `effectData`; stamps persist in field state |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Trace

`planDeepTillEffect` (`tools/registry-work-orders.ts:471`) accepts `deepDepthCm`/`deepDepthMm`/`deepDepthIn` and `shankSpacingCm` (aliases), defaults to `TILL_SETTINGS_DEFAULTS` (30 cm / 30 cm), and validates against `MACHINE_PHYSICS_BOUNDS` (`minTillDepthCm: 5`, `maxTillDepthCm: 60`, `minShankSpacingCm: 15`, `maxShankSpacingCm: 120` in `state/foundation-seams.ts:158–161`). Out-of-range settings return `INVALID_TILL_SETTINGS` with the bounds — a caller cannot label a pass "deep ripped" with an impossible geometry. Valid settings produce `effectData.kind === 'deep_till'` with `workingDepthCm`, `shankSpacingCm`, `passes`.

`applyFieldOperationCompletion` (`engine/crop-operations.ts:1914–1951`) consumes the settings: `depthFactor = clamp(depth/30, 0.2, 1.5)`, `deepReach = clamp((depth−25)/20, 0, 1)`, `spacingFactor = clamp(30/spacing, 0.5, 1.5)`, `deepRelief = deepReach × spacingFactor`; `deepCompaction = (field.deepCompaction ?? field.compaction ?? 0) × (1 − 0.55 × deepRelief) + uplift × 0.15` and `rootingDepthCm = min(200, max(existing, 60 + deepRelief × 60))`. A shallow/invalid pass yields `deepReach = 0`, so it does not claim full relief. `deepTillFuelUpliftPct` (`machinery-system.ts:949`) charges up to 15% extra draft burn from the same reach/spacing basis.

**Calibration seam is live, not advertised-only.** `CALIBRATION_KINDS` includes `cultivator_depth` (365 d, 1 worker-hour) and `tyres` (365 d, 0.5 h) (`engine/calibration.ts:39–91`). `calibrate_equipment` (`machinery-logistics.ts#calibrateToolEntry`) admits `cultivator_depth` for `tillage` machines and `tyres` for tractors. In `regimeFuelUplift` (`machinery-system.ts:979`), `cultivatorDepthOverdue: operation === 'till' && overdue('cultivator_depth')` and `tyresOverdue: overdue('tyres')` both feed `calibrationFuelUpliftPct`; `applyCalibrationConsequences` stamps `CULTIVATOR_DEPTH_UNCALIBRATED` and `TYRES_UNCALIBRATED` notices naming `calibrate_equipment`; and `crop-operations.ts` applies `CULTIVATOR_DEPTH_SEEDBED_FACTOR` to `till_soil` seedbed quality when the gauge is overdue. No depth or tyre consequence is unwired — the prompt's "advertised but unwired depth/tyre seam" concern is not present.

## Entity-specific checks

- Newly acquired subsoilers carry no `calibrationDays` stamp; `calibrationOverdue` treats that as never calibrated, so the depth/tyre fuel debit bites from the first pass until the agent calls `calibrate_equipment`.
- `calibrate_equipment` refuses laid-up machines (`MACHINE_LAID_UP`) and freezing days (`FROZEN_GROUND`), with explicit retry hints.

## Resolved since prior audit

Deep-till settings and fuel seam (invalid depth/spacing bounds + draft burn + deep-compaction reduction) — **Resolved** in current source; re-derived above.

## Findings

- No stage-specific finding. The condition-dependence of the relief is [SUB-CONDITION-RELIEF](../findings-and-fixes.md) (stage 9).

Back to the [pack index](../README.md).
