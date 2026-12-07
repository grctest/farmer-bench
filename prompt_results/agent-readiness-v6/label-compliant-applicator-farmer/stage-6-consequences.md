# Stage 6 — Consequences

Completed-spray REI closure, supervisor-override illness/WPS consequences, drift complaints and standing, efficacy loss, resistance accumulation, inventory/ledger cost and PHI harvest handling.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `activate_work_order`, spray settlement, `get_spray_stop_status` |
| Reachable | Pass | REI stamped by completed spray; activation reads `field.rei.untilTick` |
| Executed | Pass | `SAFETY_BLOCK` unless override (`registry-work-order-activation.ts:747-774`) |
| Effective | Pass | override records violation + notice + worker injury (`reiOverrideConsequence`, `application-constraints.ts:1422-1436`) |
| Observable | Pass | `NOTICE-REI_OVERRIDE_ILLNESS-*`, `SPRAY_DRIFT_COMPLAINT`, `SPRAY_STOP_BREACH` |
| Settled | Partial | drift complaints routed at completion; resistance stamp per pass |
| Repeatable | Partial | no runtime evidence of a gated vs ungated cash difference |

## Per-stage trace

- **Tool / schema:** `activate_work_order`; spray completion via scheduler; `get_spray_stop_status` (`observability.ts:2766`).
- **Registration / availability:** scheduler/field-work registries.
- **Handler:** `activateOperationWorkOrder` (`registry-work-order-activation.ts`), `applySprayWorkOrder` (`engine/crop-operations.ts`).
- **Engine mutation:** REI closure; violation; notice; worker fatigue/morale/injury seam; drift complaint via `applySprayDriftComplaints` (`crop-interventions.ts:342`); resistance via `resistanceStampAfterPass` / `withRecordedSprayMode`.
- **Scheduler / Night caller:** `runScheduler` (`scheduler/index.ts:663`), `postWorkOrderCosts` (`:1924`), `communityComplaintsNight` (`finance/lifecycle-night.ts:20`).
- **Persisted state / invariants:** `field.rei`, notices, neighbour standing/complaints, resistance factor, inventory, ledger.
- **Observation / alert:** alert map `SPRAY_STOP_BREACH → get_spray_stop_status` (`observe-alerts.ts:3324`).
- **Ledger / NAV:** chemical inventory consumed; cost posted; stop-breach rebook debit (`crop-operations.ts:1185-1219`).
- **Source symbols:** `[[src/farmbench/engine/application-constraints.ts#reiEntryBlocked]]`, `[[src/farmbench/engine/application-constraints.ts#reiOverrideConsequence]]`, `[[src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints]]`, `[[src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray]]`.
- **Evidence class:** source-verified.

## Key observations

- REI closure is enforced at activation, not at booking, and `reiOverrideConsequence` has a live caller there.
- `reiEntryOutcome` (`crop-interventions.ts:455`) is a testable helper; verify caller coverage before treating it as the live path (the activation path implements the same consequence inline).
- Drift complaints are seeded from actual completed-spray geometry and are deduplicated by `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` (`crop-interventions.ts:410-411`).
- PHI is checked at booking/activation against a harvest day; harvest gating consumes residue elsewhere (out of this persona's core).

**Stage verdict: Partially functional.**
