# Stage 8 - Interaction with fields, herds, machines and staff

**Claim under test:** the booking consumes a real `fieldId` in M/A/E and `applyFieldOperationCompletion` changes only that field's residue/soil; hired crew-days substitute for an unavailable owned tractor/operator without double-counting; conservation and neighbouring-field rules are respected; and the service stays distinct from tiling, plant, drill and combine.

## Verdict: Fully Functional (Low `TL-08`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field and phase | `hire-contractor.ts:277-324,633-665,196` | source-verified | Pass |
| Only that field changes | `src/farmbench/engine/crop-operations.ts:1655-1660` (fields copy indexed by id) | source-verified | Pass |
| No machine wear/fuel | `hire-contractor.ts:1101-1103,1182-1184` | source-verified | Pass |
| No worker/fatigue write | none in handler | source-verified | Pass |
| Conservation rules | `tillage-policy.ts` gates at hire and settlement | source-verified | Pass |
| No herd/hive effect | no livestock/apiary write | source-verified | Pass |
| Distinct from tiling | `hire-contractor.ts:1047-1087` branch order | source-verified | Pass |
| Spec start day declared | `src/farmbench/engine/state/record-state.ts:97-114` | source-verified | `TL-08` |

## Trace

- **Public tool/action.** `hire_contractor`.
- **Registration and availability.** M/A/E.
- **Handler.** Immediate effect or booked spec.
- **Engine mutation.** Field state only.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Field invariants; booking invariants.
- **Observation and alerts.** Booking row.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TL-08` (Low).
