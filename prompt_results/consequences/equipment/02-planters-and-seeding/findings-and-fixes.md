# Findings and fixes - planters and seeding

## Resolved since prior audit

None (no prior equipment audit exists).

## Open findings

### F-02-01 - Medium - Planter calibration consequence is read at completion, not at pass time

- File/symbol: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
  (lines ~880-935) and `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`.
- Caller chain: work-order completion -> calibration source resolved from
  `order.machineId`/`configuredAttachmentId`/`attachmentId` -> `calibrationOverdue(...)`.
- Before/after: a pass run with an overdue planter, then calibrated in the same
  phase (before the Night pass), settles as if the planter had been calibrated
  for the whole pass: full population and no emergence penalty.
- Ledger/NAV: no direct cash effect; the stand is better than the work performed.
- Fix: stamp the calibration verdict (or ordinal) on `WorkOrderEffectData` when
  the order progresses, and settle from that stamp at completion.
- Regressions:
  - Negative: plant with overdue planter, calibrate before completion, assert the
    12% population thinning still applies to the already-worked acres.
  - Positive: calibrate before activation, plant, assert no thinning.

### F-02-02 - Medium - Contaminated seed lot has a dock factor but no disposal tool path

- File/symbol: `src/farmbench/engine/crop-completion.ts#seedLotExitGate`
  (`SEED_MAX_DOCKAGE` with `disposalCostCentsPerUnit`), `#seedLotContaminationShare`.
- Caller chain: planting consumes the lot; the gate returns a dock factor for a
  partial contamination and a disposal cost at full contamination.
- Before/after: a 50%-contaminated lot is plantable at a dock; the declared
  disposal cost has no verified public handler in the audited tool groups.
- Fix: register/point a disposal action (or relicense path) for a contaminated
  seed lot, or document the lawful fallback in the gate result.
- Regressions:
  - Negative: plant a fully contaminated lot -> expect `SEED_DISPOSAL` refusal.
  - Positive: dispose of it for the published per-unit cost and assert inventory
    removal posts once.

### F-02-03 - Low - Per-order calibration notices are noisy for one machine

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`
  (`NOTICE-PLANTER-CALIBRATION-<year>-<day>-<order>`).
- Before/after: one planter used on two orders the same day emits two notices.
- Fix: key by machine and day, or aggregate orders in one notice.
- Regressions: Negative: two orders, expect one notice; Positive: a second day
  emits a new notice.
