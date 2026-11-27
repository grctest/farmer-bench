# Findings and fixes — hands-off delegator farmer (v6)

Severity-ranked, re-derived against current source only. No runtime probe was run; every finding is **source-verified, runtime not re-probed** (reference figures are **committed-artifact**). Prior v3/v4 and v2 large-crew IDs were used only as leads; two v4 items are visibly closed and not re-listed.

## Status summary

| ID | Severity | Stage | Status | One-line change |
|---|---|---|---|---|
| HD-04 | High | 7 | not verifiable | No delegation-only reference; seed 1 negative. |
| HD-01 | Medium | 1/3 | still-open | Autonomy policy write-only. |
| HD-02 | Medium | 5 | still-open | Conduct counters hidden. |
| HD-03 | Low | 2 | still-open | Wrong enabling tool on foreman rejection. |

## Severity-ranked table

| ID | Sev | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan |
|---|---|---|---|---|---|---|---|---|
| HD-04 | High | 7 | No calibrated-versus-blind-trust counterfactual; seed 1 negative. | `docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | Publish a fixed-seed delegation counterfactual through `runLensCounterfactual`; keep floor calibration external. | Calibrated autonomy NAV exceeds blind trust under fixed seed. | Critical unreviewed work fails closed with withheld pay. | — |
| HD-01 | Medium | 1/3 | No `autonomy` observation object and no `get_autonomy_policy` read tool. | `src/farmbench/engine/observe.ts`, `src/farmbench/tools/registry/labor-performance.ts#set_autonomy_policy` (`:69`) | Add an `autonomy` object to crew readiness sourced from `state.workerSeams` and register a read-only `get_autonomy_policy`. | Agent reads back threshold/autoVerify after setting them. | Unset policy returns neutral defaults, not fabrication. | — |
| HD-02 | Medium | 5 | Performance report omits reliability/coaching/warning/rework/incident counters. | `src/farmbench/engine/worker-performance.ts#workerPerformanceReport` (`:292`) | Return the counters and `reliabilityScoreFor`, then spread them into the tool payload. | Agent sees why a tier/delegation quality changed. | A clean worker returns zero counters. | — |
| HD-03 | Low | 2 | `FOREMAN_NOT_AUTHORISED` returns `enablingTool: 'hire_worker'`. | `src/farmbench/tools/registry/labor-performance.ts` (`:94-96`) | Branch on worker existence: existing non-foreman → `promote_worker`; no worker → `hire_worker`. | Rejection for an existing hand names `promote_worker`. | A missing worker still names `hire_worker`. | — |

## Note on closed v4 findings

Visibly fixed in current source and not open here: manager-vs-auto review separation in `delegationQuality` (`worker-performance.ts:57`), owner-capability dispatch block (`owner-exposure.ts:137`, `dispatcher.ts:1041`), single `get_delegation_status` registration (`delegation.ts:298`, duplicate filtered at `registry.ts:185`), and `ownerRecoveryGuidance` wiring in observation/dispatcher.
