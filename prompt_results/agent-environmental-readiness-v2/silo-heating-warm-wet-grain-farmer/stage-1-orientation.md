# Stage 1 — Orientation

Does the storage readout expose lot moisture, temperature, wet-holding hours and
the heating flag before the Night pass?

## Evidence matrix

| Field | Exposed? | Source | Evidence class |
| --- | --- | --- | --- |
| Moisture % | Yes | `src/farmbench/engine/observe-views-slices.ts:178-180` | source-verified |
| Wet-holding hours | Yes | `observe-views-slices.ts:199-205` | source-verified |
| Wet-holding limit | Yes (structure summary) | `observe-views-slices.ts:152-154` | source-verified |
| Heating flag | Yes | `observe-views-slices.ts:205`, `drying.ts:1408` | source-verified |
| Grain temperature | No (flag only; readout takes `lot.grainTemperatureC ?? 25`) | `observe-views-slices.ts:169` | source-verified |
| Mycotoxin risk / sample-grade | Yes | `observe-views-slices.ts:203-204` | source-verified |

## Per-stage trace

- **Tool/schema:** storage observation slice.
- **Registration/availability:** part of the standard storage view.
- **Handler:** `grainStorageRiskReadout` (`src/farmbench/engine/drying.ts:1340`).
- **Engine mutation:** read-only.
- **Scheduler/Night caller:** none (observation).
- **Persisted state/invariants:** lot fields bounded by storage invariants.
- **Observation/alert:** enabling tool set to `manage_storage` when heating.
- **Ledger/NAV:** none.
- **Source symbol:** `grainStorageRiskReadout` (`drying.ts:1340`).
- **Evidence class:** source-verified.

## Assessment

The agent can see moisture, wet hours, the heating flag and the suggested tool.
It cannot see the grain temperature actually used, so it cannot predict the
threshold crossing precisely. FB-SH-02 covers the temperature mismatch.
