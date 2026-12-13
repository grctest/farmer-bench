# Stage 8 - Interaction with fields, herds, machines and staff

**Claim under test:** the booking consumes a real `fieldId` in M/A/E; completion changes only that field's soil/drainage state; crew-days substitute for owned machine/operator without double-counting; no-till conservation rules and neighbours are respected; and the service is distinct from `till`, `combine_harvest` and `plant`.

## Verdict: Fully Functional (Low `TD-11`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field and phase | `hire-contractor.ts:277-324,633-665,196` | source-verified | Pass |
| Only that field changes | `src/farmbench/engine/coop-system.ts:751-756` (map by id) | source-verified | Pass |
| No machine wear/fuel | `hire-contractor.ts:1101-1103,1182-1184` | source-verified | Pass |
| No operator double count | no worker/fatigue write | source-verified | Pass |
| No herd/hive effect | no livestock/apiary write | source-verified | Pass |
| Distinct from till | `hire-contractor.ts:1047-1087` branches tiling before till; `opMap` `:776-787` | source-verified | Pass - tiling uses the tile install, not the till effect |
| Spec start day declared | `src/farmbench/engine/state/record-state.ts:97-114` | source-verified | `TD-11` |

## Trace

- **Public tool/action.** `hire_contractor`.
- **Registration and availability.** M/A/E.
- **Handler.** Tile install or spec.
- **Engine mutation.** Field drainage record only.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** `assertFieldDrainage`.
- **Observation and alerts.** Booking row.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TD-11` (Low).
