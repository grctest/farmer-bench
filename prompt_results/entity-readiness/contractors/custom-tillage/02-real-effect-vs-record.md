# Stage 2 - What it actually does versus what it only records

**Claim under test:** the hire completes a real `till` field operation through `applyFieldOperationCompletion` that changes residue, seedbed and soil state on the named field, and the effect persists.

## Verdict: Partially functional (`TL-02`)

The field effect is real on both paths. The order carries no `till_soil` effect data, so the pass runs the default branch and never stamps a prepared seedbed.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Immediate till applies field completion | `hire-contractor.ts:1060-1087` -> `src/farmbench/engine/crop-operations.ts:1585-1592,1822-1930` | source-verified | Pass |
| Booked till applies field completion | `src/farmbench/engine/coop-system.ts:869-880` -> `applyFieldOperationCompletion` | source-verified | Pass |
| Residue/compaction changes | `crop-operations.ts:1822-1930` | source-verified | Pass |
| Effect persists on field | `crop-operations.ts` writes `fields[fieldIndex]` | source-verified | Pass |
| `till_soil` effect data supplied | `hire-contractor.ts:1064-1084` and `coop-system.ts:873-878` build orders without `effectData` | source-verified | Fail (`TL-02`) |
| Depth/passes defaults | `crop-operations.ts:1832-1835` (`depthCm = 10`, `passes = 1`) | source-verified | Consequence |
| Seedbed quality stamp | `crop-operations.ts:1860-1867,1895-1902` requires `tillEffect` | source-verified | Fail - no `seedbedPrepared`/`seedbedQuality` (`TL-02`) |
| Direct work-order path supplies it | `src/farmbench/tools/registry-work-orders.ts:531-575` | source-verified | Contrast - `till_soil` effect is built there |
| Charge follows the effect | `hire-contractor.ts:1088-1100`; `coop-system.ts:1239-1251` | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor { service: 'till', fieldId }`.
- **Registration and availability.** M/A/E.
- **Handler.** Immediate branch; booked spec.
- **Engine mutation.** `applyFieldOperationCompletion` on the till operation.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** Field residue, compaction, soil; booking removal.
- **Observation and alerts.** Booking row; field state in observation.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TL-02` (Medium).
