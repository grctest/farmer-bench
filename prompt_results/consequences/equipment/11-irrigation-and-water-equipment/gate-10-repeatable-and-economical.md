# Gate 10 — Repeatable and economical

**Verdict: Pass (source-derived); runtime not re-probed.**

| Field | Evidence |
|---|---|
| Public tool / action | A second season of the same water tools |
| Handler | All water entries are optional/augmentation-safe (`WaterOpsState` optional, `water-operations.ts:104-115`) |
| Engine mutation | none that traps the harness |
| Scheduler / Night caller | `advanceWaterOpsNight` returns state unchanged when no arms are due (`:427`); `advanceSensorDriftNight` returns unchanged when not Night (`sensor-irrigation.ts:100`) |
| Persisted state | optional seams default to empty (`waterOpsFor`, `:149`) |
| Observation | n/a |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV | guard paths return typed codes (`INSUFFICIENT_FUNDS`, `ALREADY_CONTAINED`, `UNKNOWN_FIELD`) without mutation |
| Exact source symbol | `waterOpsFor`, `advanceWaterOpsNight` |
| Evidence class | source-derived (committed-artifact + source) |

Guard paths fail safely: e.g. `armFrostProtection` rejects duplicate same-night arms (`ALREADY_CONTAINED`, `:364`) and caps at 4 (`:366`); `installTroughHeater` caps at 16 (`:504`). Support cost is kept separate from economic viability because the seam is opt-in and inert when absent. No harness fault was identified; the actual two-season termination is not runtime-verified.
