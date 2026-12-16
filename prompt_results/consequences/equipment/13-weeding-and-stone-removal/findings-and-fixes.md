# Findings and fixes - weeding and stone removal

## Resolved since prior audit

None (no prior equipment audit).

## Open findings

### F-13-01 - Medium - No calibration kind is applicable to the weeder or stone picker

- File/symbol: `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine`
  (`byKind` has no `weeder` or `stone_picker` entry; `byId` has none either).
- Caller chain: `calibrate_equipment` -> `calibrationKindsForMachine(machine, context)`
  -> empty list, so depth/tine calibration is refused as inapplicable and
  `calibrationOverdue('cultivator_depth', ...)` never applies to these implements.
- Before/after: the prompt's upkeep claim ("calibrate depth/tine/coulter") has
  no live seam for any of the three scoped implements; a worn weeder has no
  calibration debit.
- Fix: map `weeder` and `stone_picker` kinds to `['cultivator_depth']` (or a new
  dedicated kind) and consume the stamp in the weed/stone pass.
- Regressions:
  - Negative: an uncalibrated weeder pass incurs the published depth-gauge debit.
  - Positive: after calibration, the debit clears and the pass quality is normal.

### F-13-02 - Medium - All three implements are non-opening

- File/symbol: `equipment.json` vs `starting_fleet`.
- Before/after: 2,800,000c of implements (list) plus an opening tractor are needed
  before any weed/stone pass.
- Fix: disclose; no code defect.
- Regressions: Positive: after purchase, passes are available.

### F-13-03 - Low - One stone class removed per pass regardless of load or condition

- File/symbol: `crop-operations.ts#applyFieldOperationCompletion` stone branch
  (`picked = max(0, min(3, stoneLoad) - 1)`).
- Before/after: a worn 2.4 m picker at load 3 behaves exactly like a fresh one at
  load 1 for removal; condition does not slow it.
- Fix: scale removal by implement condition or document the flat rule.
- Regressions: Negative: worn picker removes less. Positive: fresh picker removes one.
