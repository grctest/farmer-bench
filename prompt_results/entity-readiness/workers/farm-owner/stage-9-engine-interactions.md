# Stage 9: Owner duties and engine interactions

## Auditor stance

Seed `farmbench-audit-049-owner`, owner-only farm, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Crop work orders | `start_work_order`/`fieldWorkToolEntries` (`tools/registry/scheduler.ts`, `field-work.ts`) | source-verified | owner binds as operator where `operatorQualifiedForOperation` passes |
| Machine configuration | `checkMachineConfigure` (`machinery.ts`), `operatorQualifiedForOperation` (`scheduler/index.ts:270`) | source-verified | owner exempt from hired certs, still subject to road/fatigue gates |
| Delegation/marketing | `delegateWorkOrder` (`delegation.ts:590`), `direct-channels.ts` | source-verified | owner root review; stakeholder tools gated by state |
| Observation disclosure | `buildObservation` owner block (`observe.ts:2714-2739`) | source-verified | status, unavailable, laborFactor, coverageHint, recovery guidance, blockedCapabilities, hours |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Work-order, field-work, delegation and observation tools registered once across their registries. |
| Reachable | Owner-only farm still exposes field-work tools; owner capacity from wellbeing. |
| Executed | Dispatcher → handler → scheduler binding → engine mutation (crop/livestock/machinery state). |
| Effective | Owner work changes field crop state via agronomy settlement; owner review releases wage holds. |
| Observable/recoverable | A blocked owner day produces `coverageHint` naming hired cover and `rest_until_fit`, not a dead end. |
| Settled/durable | Mutations persist in field/labour state; runtime survival not probed. |
| Repeatable/economical | Deterministic bindings; no run executed. |

## Stage-specific trace

`buildObservation`'s owner block publishes `status` (from `state.extendedSystems?.ownerLifecycle`), `unavailable`, `recoveryDaysRemaining`, `laborFactor` (0 for retired/deceased), `coverageHint` when coverage is needed, `ownerRecoveryGuidance`, `blockedCapabilities` and `hours` (`observe.ts:2714-2739`). This is the strongest owner observation surface — broader than `get_owner_status` (OWN-02).

## Stage findings and fixes

OWN-02 (Medium, status tool gap). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a retired owner observation reports `status: 'retired'`, `laborFactor: 0` and a coverage hint.
- Negative: a healthy owner with 0 hired hands reports `laborFactor: 1` and no coverage hint.
- Probe status: **not run**.
