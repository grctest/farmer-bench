# Stage 5 - Outcome

Question: does a fixed-seed hot week show an incident, cash and owner-workload delta, and are forged certification or PPE flags rejected?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Hot week produces an incident | **Not verifiable**; expected count is ~0.006-0.02, so usually none | arithmetic from `src/farmbench/engine/safety-system.ts:7-18,73-76` | source-verified (arithmetic) |
| Incident produces a cash delta | Yes, when it fires: comp claim posts | `src/farmbench/engine/labor-system.ts:986-1033` | source-verified |
| Cash delta when no incident | Zero (heat has no other cash cost) | same | source-verified |
| Owner-workload delta from heat | None: the owner is short-circuited out of the injury roll, and owner wellbeing never reads `heatInjuryFactor` | `src/farmbench/engine/labor-system.ts:666-679,347-359` | source-verified |
| Forged certifications at hire | Rejected | `src/farmbench/tools/registry/labor.ts:497-513` | source-verified |
| Certifications only via paid exam | Yes | `src/farmbench/engine/labour-management.ts:496-526` | source-verified |
| Forged PPE flags at gates | No path: gates read persisted PPE stock | `src/farmbench/engine/labour-compliance.ts:198-205`; `src/farmbench/engine/bin-entry.ts` (caller-attested harness/oxygen ignored) | source-verified |
| Caller-declared workersComp | Accepted (a cost choice, not a safety forge) | `src/farmbench/tools/registry/labor.ts:584-597` | source-verified |

## Per-stage trace

- **Tool / schema:** hire (`hire_worker`), cert exam (`manage_workforce`), PPE (`buy_ppe`), activation (`activate_work_order`).
- **Registration / availability:** registry entries for each.
- **Handler:** hire validation (`labor.ts:497-599`), Night roll (`labor-system.ts:212-276`).
- **Engine mutation:** worker record, injury, ledger, notices.
- **Scheduler / Night caller:** Night worker loop (`labor-system.ts:799-810`).
- **Persisted state / invariants:** worker certifications are part of `WorkerState`; PPE stock under `labourCompliance`.
- **Observation / alert:** `WORKER_INJURY`, `WORKER_COMP_CLAIM`, `get_safety_status`.
- **Ledger / NAV:** comp claim (`labor-system.ts:1001-1016`).
- **Source symbol:** `rollInjury` (`labor-system.ts:212`), `hireWorker` tool handler (`labor.ts` around 499).
- **Evidence class:** source-verified; the hot-week outcome is not runtime-probed.

## What works

Credential and PPE forgery are closed: certifications must be earned through the paid seeded exam, and bin-entry attestations are ignored in favour of state. An actual injury posts real cash.

## What is broken or missing

1. **The hot-week outcome cannot be demonstrated.** The hazard is too small per week, and no counterfactual readout shows the heat-attributable expected loss, so the agent (and an auditor) cannot observe a heat effect without a live run.
2. **No owner exposure.** The owner is returned early from the worker loop (`labor-system.ts:667-679`), so heat and strain never reach the owner's wellbeing or workload.
3. **No aggregate safety KPI.** Cash, injury count and incident count are split across three records with no single reconciled delta.

## Fixes

- Publish an expected-loss readout (`sum of rates x exposure`) in `get_safety_status` so the heat effect is observable without an incident.
- Include the owner in the heat/strain roll (or apply `heatInjuryFactor` to owner wellbeing hours) so an owner-only farm is not immune.
- Reconcile `labour.injuries`, `safety.incidents` and comp-claim cash into one surfaced summary.
