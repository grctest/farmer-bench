# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are lactation, components, SCC, tank temperature, cooler state, withdrawals and next actions visible?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_herd_status` (`foundation.ts:282`), `manage_dairy action=get_dairy_status`, `get_observation` |
| Registration | livestock group `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; foundation status |
| Handler | `herdStatus` publishes breeding state, milk/withdrawal, tank fields through the herd detail view; `manage_dairy` status reads tank, grade, incidents |
| Engine | `src/farmbench/engine/dairy-operations.md` → `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` (line 507), `#headWeightedTankTempC` (488), `#milkOutletBlock` |
| Persisted state | herd `tankTempC`, `sccK`, lactation fields; machine `milkCapacityL`/`milkUsedL` |
| Observation/alert | `ObservationBasis`-labelled tank readout, withdrawal clocks, mastitis notices |
| Ledger/NAV | read-only |
| Invariant | `assertLivestock` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
