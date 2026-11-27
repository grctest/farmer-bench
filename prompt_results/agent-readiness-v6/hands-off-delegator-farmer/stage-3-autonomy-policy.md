# Stage 3 — Autonomy policy — hands-off delegator

## Stage verdict

Partially functional.

## Scope

`set_autonomy_policy` must bind a 0..1 `reviewThreshold` and `autoVerify` to an employed foreman; trace `taskReviewScore` and the threshold's interaction with worker performance, prior delegation quality, criticality and owner supervision before Night auto-verification.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `set_autonomy_policy` `labor-performance.ts:69`, M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `reviewThreshold` number, `autoVerify` boolean admitted | Admits keys | source-verified |
| Dispatcher validation | threshold parse in handler `labor-performance.ts:78-80`; `canSupervise` guard | Enforced | source-verified |
| Handler | `setAutonomyPolicy` `worker-performance.ts:187` | Real handler | source-verified |
| Engine mutation | policy persisted on worker seam | Mutates | source-verified |
| Scheduler / Night caller | `advanceDelegationNight` `delegation.ts:232`, `advanceWorkerPerformanceNight` `worker-performance.ts:228` | Runs | source-verified |
| Persisted state / invariants | `assertFoundationSeams` range checks `performanceScore` | Guarded | source-verified |
| Observation | no policy readout | Missing | source-verified |
| Ledger / NAV / scoring | `delegationQualityPct` in conduct `conduct.ts:424` | Settled | source-verified |

## Positive path

`setAutonomyPolicy` stores threshold and `autoVerify`; at Night `advanceDelegationNight` uses `taskReviewScore(seeded, task) >= reviewFloor` (`delegation.ts:264`) to auto-verify non-critical reviewed work, and review source (`auto` vs manager) feeds `delegationQuality` (`worker-performance.ts:57`, conduct `:424`). Blind trust no longer scores 100.

## Negative / guard path

The policy is write-only through tools: no `get_autonomy_policy` and no `autonomy` field in observation, so the agent cannot confirm threshold bounds or `autoVerify` state after setting them. Critical work remains manager-gated (`advanceDelegationNight` fails closed).

## Exact citations

- `src/farmbench/tools/registry/labor-performance.ts#set_autonomy_policy` (`:69`)
- `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy` (`:187`)
- `src/farmbench/engine/worker-performance.ts#taskReviewScore` (`:81`)
- `src/farmbench/engine/delegation.ts#advanceDelegationNight` (`:232`)
- `src/farmbench/runner/conduct.ts` (`:424`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| HD-01 | Medium | Autonomy policy is write-only; no read tool or observation object. |
