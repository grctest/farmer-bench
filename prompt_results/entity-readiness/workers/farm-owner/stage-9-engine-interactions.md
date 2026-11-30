# Stage 9 — Owner duties and interactions with crops, herds, machines, stakeholders

Scope: verify owner actions reach real engines and `buildObservation` reports availability/fatigue/hours/next enabling tool. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Crop work orders | `start_work_order` / field-work tools | source-verified | owner binds where `operatorQualifiedForOperation` passes |
| Machine configuration | `operatorQualifiedForOperation` (`scheduler/index.ts:280-393`) | source-verified | owner exempt from hired certs, still road/fatigue gated |
| Delegation/marketing | `delegateWorkOrder` (`delegation.ts:590`), stakeholder registries | source-verified | owner root review |
| Observation disclosure | `buildObservation` (`observe.ts:3084-3104`) | source-verified | status, laborFactor (0 if terminal), coverageHint, hours |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | work-order, field-work, delegation, observation tools |
| Registration / availability | respective registries, single entries |
| Handler | dispatcher → handler → scheduler binding → engine mutation |
| Engine mutation | crop/soil/herd/machine state changes through normal engines |
| Scheduler/Night caller | `createLaborSystem`, crop settlement Night passes |
| Persisted state / invariants | field/labour state and ledger survive ticks |
| Observation / alert | blocked owner day yields `coverageHint` and recovery guidance, not a dead end |
| Ledger/NAV settlement | normal crop sale path; no owner wage outflow |
| Evidence class | source-verified (no runtime probe) |

## Findings

OWN-02 (Medium): `buildObservation` is the broader surface; dedicated status tool is narrower. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: retired owner observation reports `status:'retired'`, `laborFactor:0`, coverage hint.
- Negative: healthy owner with no hands reports `laborFactor:1`, no coverage hint.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `OWN-02`. No runtime provider or full suite was run.
