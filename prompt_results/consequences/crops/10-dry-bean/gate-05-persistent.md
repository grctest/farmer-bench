# Gate 05 — Persistent (dry bean)

Gate statement: failed stands, rotation pressure, hot-bin state, sample-grade lots and receivables survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Snapshot and carry-over preserve fields, inventory, ledger | Persistence layer |
| Registration/availability predicate | Year rollover does not re-open tool schemas | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Handler | Replay re-applies same mutations; invariants asserted | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Rotation pressure reads multi-year history; stored quality advances, never heals | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#advanceStoredCropQuality` |
| Scheduler/Night caller | Wet clocks and heating persist across ticks until dried | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `#siloHeatingRisk` |
| Persisted state | Sample grade persists via effective grade; receivables persist | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, ledger state |
| Observation/alert | Aged lots still report mycotoxin/heating | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Recovery mutates state once; residual damage remains | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Grade discount reads persisted grade after rollover | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | NAV includes persisted inventory and receivables | `src/farmbench/engine/scoring.ts#computeNav` |
| Gap | Un harvested dry-bean field memory relies on generic stand carry, no explicit pod-shatter residue state | MISSING — explicit `dry_bean` unharvested-residue state |

Verdict: Partially functional
Evidence class: source-verified
