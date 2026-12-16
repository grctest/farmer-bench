# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `get_storage_status`, `get_bin_safety_status`, `get_observation` |
| Observation/alert | wet/hot fill hints, heating estimate with temperature source label, safe moisture, capacity/overfill, due inspection, failed structure, mixing spread, grade decay; bin-entry denial reasons per lot. |
| Recovery action | named tools in the readout (`manage_storage`, `repair_structure`, `assign_bin_observer`). |
| Buyer/disposal gate | n/a |
| Ledger/NAV | read-only |
| Exact source symbol | `tools/registry/storage.ts#storageToolEntries`; `observe-views.ts` storage slices |
| Evidence class | source-verified |

**Verdict: PASS.** Grain temperature is labelled `provisional_assumption` when not recorded rather than imitating a measurement.
