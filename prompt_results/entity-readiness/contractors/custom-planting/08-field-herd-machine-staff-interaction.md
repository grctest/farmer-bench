# Stage 8 - Interaction with fields, herds, machines and staff

**Claim under test:** the booking consumes a real `fieldId` in M/A/E and `plant_field` changes only that field's stand; hired crew-days substitute for an unavailable owned planter/operator without double-counting; rotation memory and seed inventory are respected; and the service is distinct from `drill`, `till`, `tiling` and `combine_harvest`.

## Verdict: Fully Functional (Low `PL-07`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field and phase | `hire-contractor.ts:277-324,633-665,196` | source-verified | Pass |
| Only that field's stand changes | `applyPlantCompletion` indexes the order's field | source-verified | Pass |
| No machine wear/fuel | `hire-contractor.ts:1101-1103,1182-1184` | source-verified | Pass |
| No worker/fatigue write | none in handler | source-verified | Pass |
| Rotation memory respected | `priorCropHistory`/rotation checks in the plant path | source-verified | Pass |
| Seed inventory respected | seed drawdown in `plant_field` | source-verified | Pass |
| No herd/hive effect | no livestock/apiary write | source-verified | Pass |
| Distinct from drill | separate ids/rates/pools (`contractor-capacity.ts:60-99`) | source-verified | Pass |
| Spec start day declared | `src/farmbench/engine/state/record-state.ts:97-114` | source-verified | `PL-07` |

## Trace

- **Public tool/action.** `hire_contractor`, `plant_field`.
- **Registration and availability.** M/A/E.
- **Handler.** Booking spec and plant order.
- **Engine mutation.** Stand only (plus seed inventory).
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Stand and inventory invariants.
- **Observation and alerts.** Booking row and stand view.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `PL-07` (Low).
