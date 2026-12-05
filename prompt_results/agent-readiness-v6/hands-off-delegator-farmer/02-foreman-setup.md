# Stage 2 — Foreman setup

Public tools: `hire_worker role=foreman`, `promote_worker`, `assign_report`.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Scheduler/Night | Persisted / invariants | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `hire_worker`, `promote_worker` (`registry/labor.ts:736`) | labour domain, M/A/E | priced hire / role promotion | onboarding ramp in labour Night | `labour.workers.role` | enabling hints name both tools (`labor-performance.ts:96-100`) | hiring cost via labour-market seam | `engine/labour-management.ts#hireMarketCandidate`, `engine/labour-ramp.ts#onboardingRampDays` | SV — pass |
| Reachable | `assign_report` | `available` only with employed worker (`delegation.ts:33-34`) | `assignReport` | `supervisorAvailable` (fatigue/injury) | `workerSeams.managerId` via `upsertWorkerSeam` | `MANAGER_EXHAUSTED` → enabling `set_worker_schedule` | none | `engine/delegation.ts#assignReport:183-213` | SV — pass |
| Executed | hierarchy mutation | engine re-derives managers | `canSupervise` requires owner or employed `role=foreman` (`delegation.ts:57-65`) | — | `assertOrgHierarchy` on the candidate state before commit (`:206-212`, returns `HIERARCHY_INVALID` without mutating caller state) | specific codes: `UNKNOWN_WORKER`, `MANAGER_NOT_FOREMAN`, `SPAN_EXCEEDED`, `INVALID_REPORT` | none | `engine/delegation.ts#assertOrgHierarchy:145-180` | SV — pass |
| Effective | span/cycle guards | owner span 10, foreman span 5 (`OWNER_SPAN_OF_CONTROL`, `FOREMAN_SPAN_OF_CONTROL`) | `spanFor` returns 0 for non-supervisors | — | invariant throws on duplicate owner, self-manager, unknown manager, over-span, cycles | org chart shows healed manager (`managerFor` falls back to owner when stored manager no longer supervises, `:78-85`) | — | `engine/delegation.ts#spanFor:88-91` | SV — pass |
| Settled/durable | hierarchy persists on worker seams; `assertDelegationState` wired into `assertStateInvariants` (`invariants.ts:66,140`) | — | — | Night standing duties preserve seams (`advanceDelegationNight` calls `advanceStandingDuties` first, `delegation.ts:424`) | yearly/phases survive because seams are state, not call args | `get_org_chart` | none | `engine/state/invariants-extra.ts#assertDelegationState:641` | SV — pass |

## Trace

No ordinary hand becomes a supervisor through a caller label: `canSupervise`
reads persisted `worker.role === 'foreman'` and employment; `managerFor` heals
stale seams to the owner, so a fired/demoted foreman's reports silently revert
to owner supervision in reads — observable via `get_org_chart`, though the
heal is not itself notice-emitting (agent must re-read the chart; Low friction
at most, not separately ranked).

**Stage verdict: Fully functional (source-verified).** Runtime not re-probed.
