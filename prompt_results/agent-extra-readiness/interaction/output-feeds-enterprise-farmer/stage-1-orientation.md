# Stage 1: Orientation

The agent must see source lots, processed outputs, line capacity and inventory
quantities before it transforms anything.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_value_added_status` (tools/registry/value-added-processing.ts:151-207), `get_inventory` |
| Reachable | Pass | Tool entries are registered in `valueAddedToolEntries` (same file:73) |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Observation includes `valueAddedObservation` (engine/observe.ts:3501-3504) |
| Observable | Pass | `valueAddedAlerts` surfaces spoilage (engine/observe-alerts.ts:1965+) |
| Settled | Pass (source) | Read-only tool returns persisted lots/batches |
| Repeatable | Pass | Phase `*`, read-only |

## Trace

- Tool/schema: `get_value_added_status` returns `lines`, `batches`, `profiles`
  and `finishedLots` with engine price and expected revenue
  (tools/registry/value-added-processing.ts:159-205).
- Registration/availability: entry order 146.2, domain `field_work`, phase `*`
  (same file:151-157).
- Handler: pure read of `state.extendedSystems.valueAdded` and
  `state.inventory` (same file:161-206).
- Engine mutation: none (read-only).
- Scheduler/Night caller: n/a.
- Persisted state/invariants: `assertValueAddedState` bounds line and batch
  counts and sequence (engine/state/invariants-extra.ts:847-854).
- Observation/alert: `buildObservation` emits the value-added view when the
  seam exists (engine/observe.ts:3501-3504); `valueAddedAlerts` reports spoilage
  (engine/observe-alerts.ts:1965+).
- Ledger/NAV: read-only, no posting.
- Source symbol: `get_value_added_status` in
  `src/farmbench/tools/registry/value-added-processing.ts`.
- Evidence class: source-verified.

## Notes

`finishedLots` filters ids starting `VAL-LOT-` (line 169), so post-harvest
graded lots (`*-GRADED`, minted at engine/postharvest.ts:564-595) are not shown
here. That is an observability gap, recorded as 09-F2, not a flow defect.
