# Stage 1 — Orientation

Can the agent see honey grade, storage conditions, and residue holds?

Verdict: **Functional.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `get_apiary_quality`, `manage_bees` (storage/extraction/treatment), `get_observation`. |
| Registration/availability | Reachable | `apiaryToolEntries` (`src/farmbench/tools/registry.ts:199`). |
| Handler | Live | Apiary view `src/farmbench/engine/observe-views.ts:2745-2839`. |
| Engine mutation | N/A (read) | — |
| Scheduler/Night caller | N/A | — |
| Persisted state/invariants | Read | `storedGrade`, `storageLossPct`, `storageTempC`, `storageHumidityPct` (`observe-views.ts:2769-2780`). |
| Observation/alert | Live | Withdrawal and mite-window fields (`:2752-2754`, `:2832-2839`). |
| Ledger/NAV | N/A | — |

## Per-stage trace

- Per colony, the view publishes `storedGrade`, `storageLossPct`, `storageTempC` and `storageHumidityPct` (`src/farmbench/engine/observe-views.ts:2769-2780`).
- `withdrawalActive` and `withdrawalUntilTick` are published (`:2752-2754`, `:2839`).
- `miteDynamics` publishes `treatmentWindowOpen` and `withdrawalUntilTick` (`:2832-2839`).
- The foundation registry also exposes residue state: `chemicalResidueViolation` and `honeyWithdrawalUntilTick` (`src/farmbench/tools/registry/foundation.ts:762-833`).

## Notes

- The agent can see everything it needs before harvesting or treating; no gap in this stage.
