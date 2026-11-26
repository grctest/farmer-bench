# Stage 8 — Performance, autonomy, and self-supervision

Verdict: **Fully functional** (source-verified). The owner is the permanent root reviewer; coaching/warning/autonomy policies require an employed hired worker and cannot retarget the owner. Delegated review authority to a foreman does not make the owner assignable.

## Evidence matrix

| Trace element | Current reality (source-verified) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` (schemas generated, `workerId`/`worker_id` present). | `tools/registry/labor-performance.ts:30-141`; `tools/input-schema-fallbacks.json` | source-verified |
| Registration / availability | Tools registered once; descriptions state owner supervision is never assignable; gated on employed worker in engine predicates. | `tools/registry/labor-performance.ts:74`; `tools/registry.ts:380`, `:432-441` | source-verified |
| Handler | `hasEmployedWorker` requires `worker.id === workerId && worker.employed` over `state.labour.workers`; owner has no worker record, so all three writes reject with `UNKNOWN_WORKER`. `setAutonomyPolicy` additionally requires `role === 'foreman'`. | `engine/worker-performance.ts:114-118`, `:126-222` | source-verified |
| Engine mutation | Performance/coaching/autonomy fields written to worker seam for hired staff only. | `engine/worker-performance.ts:134-222` | source-verified |
| Scheduler/Night caller | `advanceDelegationNight` consults `reviewThreshold`/`autoVerify` only for `managerId !== ORG_OWNER_ID`; owner critical unreviewed work fails closed. | `engine/delegation.ts:259-280`; `engine/labor-system.ts:582-614` | source-verified |
| Persisted state + invariants | Worker seam bounded fields; delegation hierarchy always rooted at `ORG_OWNER_ID`. | `engine/state/foundation-seams.ts#WorkerSeamState`; `engine/delegation.ts:129-158` | source-verified |
| Observation / alert | `get_worker_performance` and `delegationQuality` read the same persisted seam; `get_org_chart` always shows owner as root. | `engine/worker-performance.ts`; `tools/registry/delegation.ts:88-101` | source-verified |
| Ledger / NAV settlement | No performance wage line for owner; performance affects hired pay only through withholding on failed critical tasks. | `engine/labor.ts:125-167`; `engine/labor-system.ts:861-885` | source-verified |

## Gate assessment

All seven gates pass: owner cannot be coached/warned/promoted out of role via these tools (`tools/registry/labor.ts:450` and `:700` add explicit owner-id guards), foreman auto-verification never overrides the owner's root authority in the hierarchy invariant, and owner performance influences capacity only through the wellbeing fatigue/injury channels documented in stages 4 and 7. No finding raised; the only related defect is the pre-insertion identity collision in FO-01.
