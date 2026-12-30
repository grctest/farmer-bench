# 03 — Skills, certifications and training exemption

**Stage verdict: pass.**

## Trace

| Step | Evidence | Evidence class |
|---|---|---|
| Owner exempt from hired cert gates | `operatorQualifiedForOperation` returns `true` for `W-owner` before the specialty/skill/cert checks (except CDL gate for haul/transport) (`scheduler/index.ts:282-298`) | source-verified |
| Activation exemption | activation skips `equipmentOperationSafetyGate` and the sprayer/WPS cert branches when `operatorId === 'W-owner'` (`registry-work-order-activation.ts:515-533, 477-509`) | source-verified |
| Owner is a qualified operator | `operatorQualifiedForOperation(state, 'W-owner', 'till')` returns `true` (confirmed by code path; test asserts it) | source-verified |
| Spray/PPE for owner | spray-specific respirator PPE gate still applies to owner (`registry-work-order-activation.ts:580-598`); generic machine PPE exemption for owner (`:566-579`) | source-verified |
| No phantom certs for owner | `attemptCertification` resolves `workerById` in `state.labour.workers` (`workforce.ts:1180-1188`) → `UNKNOWN_WORKER`; `train_worker` looks up `labour.workers` (`registry/labor-training.ts:34-46`) → `UNKNOWN_WORKER`; `CERT_EXAM_IDS` is a closed list (`workforce.ts:1332`) | source-verified |
| Exemption does not leak to hires | hired hands still hit `equipmentOperationSafetyGate` and the sprayer/WPS cert gates (`scheduler/index.ts:367-394`; `registry-work-order-activation.ts:517-534`) | source-verified |
| Owner cannot be promoted/fired | `promote_worker` and `fire_worker` reject `W-owner` (`registry/labor.ts:773-783, 1081-1088`) | source-verified |
| `workerSkillFactor` for owner | `1` (owner not in `labour.workers`) | source-verified (F-08) |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | yes — `activate_work_order`, `manage_workforce`, `train_worker` | `TOOL_REGISTRY` |
| Reachable | yes — owner binds without certs | `scheduler/index.ts:282` |
| Executed | yes — the exemption is a real branch, not a caller boolean | `scheduler/index.ts:282` |
| Effective | yes — no caller boolean; no phantom cert creation for owner | source-verified |
| Observable | yes — `crewReadiness.qualifiedOperations`; `get_owner_status` | `observe-views.ts:7240` |
| Settled / durable | yes — certifications live on `WorkerState`; owner has none | source-verified |
| Repeatable | not re-probed | — |

## Gaps

- **F-08 (Low):** owner has no skill/fatigue read in harvest settlement (documented
  asymmetry; the prompt's "neutral owner skill factor" caveat OWN-04).
