# Gate 6 — Observable and actionable (sorghum)

Verdict: **Partial (not fully verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Status/observation tools. |
| Handler | `buildObservation` (`src/farmbench/engine/observe.ts`); sorghum-specific readouts at `src/farmbench/tools/registry/observability.ts:869`, `:1673`, `:2072`. |
| Engine mutation | Read-only. |
| Scheduler/Night caller | Observation build (not traced). |
| Persisted state | n/a. |
| Observation/alert | Drought/heat telemetry exists; specific alert text and `enablingTool` not verified. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | n/a. |
| Source symbol | `waterStressKyDiagnostics` (`agronomy.ts:189`). |
| Evidence class | source-verified for the observability hooks; alert wording not verified. |

`waterStressKyDiagnostics` returns `{ ky, kyStageFallback }`; for sorghum the stage is always
`overall`, so `kyStageFallback` is `false` even at boot.
