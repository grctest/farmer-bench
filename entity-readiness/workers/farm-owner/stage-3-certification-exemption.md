# Stage 3 — Skills, certifications, and training exemption

Verdict: **Fully functional** (source-verified). The owner exemption is a real engine branch in both scheduler binding and activation, not a caller-supplied boolean; certification/training tools cannot grant the owner a phantom credential and cannot leak the exemption to hired hands.

## Evidence matrix

| Trace element | Current reality (source-verified) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `attempt_certification` via `manage_workforce` schema keys `{action, workerId, certification}`; `train_worker` schema includes `certification`. | `tools/input-schema-fallbacks.json` (`manage_workforce`, `train_worker`); `tools/registry/workforce.ts:150-151`; `tools/registry/labor-training.ts:34-70` | source-verified |
| Registration / availability | Certification tools registered once in their domain groups; owner tools phase `*`. | `tools/registry.ts:113-193`, `:380` | source-verified |
| Handler | `attemptCertification` resolves `workerById` (hired workers only); unknown worker → `UNKNOWN_WORKER`. `hire_worker` credentials restricted to `CERT_EXAM_IDS`. | `engine/workforce.ts:526-640`; `tools/registry/labor.ts:202-222` | source-verified |
| Engine mutation | Pass grants a real certificate/skill bump to a hired worker and posts exam fee; owner receives no credential. | `engine/workforce.ts:539-635` | source-verified |
| Scheduler/Night caller | `operatorQualifiedForOperation` returns early for `W-owner` (availability/fatigue only); hired hands pass skill/specialty/spend/spray/CDL gates. | `engine/scheduler/index.ts:239-307` | source-verified |
| Persisted state + invariants | Certs live on `WorkerState.certifications` / worker seam; `CERT_EXAM_IDS` closed vocabulary. | `engine/labor.ts:28`; `engine/workforce.ts:642-647`; `engine/state/invariants-extra.ts` cert checks | source-verified |
| Observation / alert | `get_workforce_status`/`get_action_capacity` show operator qualification via the same predicate. | `engine/observe-views.ts:1022-1032` | source-verified |
| Ledger / NAV settlement | Exam fee posts `professional_fees`/`cash` once; no owner fee path. | `engine/workforce.ts:554-577` | source-verified |

## Exemption branch detail

`operatorQualifiedForOperation` (`engine/scheduler/index.ts:239-256`) handles `operatorId === 'W-owner'` before any certification check: it rejects only when `isOwnerUnavailable(...)` or `wellbeing.fatigue >= 90`. Hired-hand cert gates (`sprayer_applicator`, `wps_handler`, CDL) begin at `:257-306` and cannot be reached for the owner. Activation mirrors this (`tools/registry-work-order-activation.ts:193-265`: spray/hired cert checks under `operatorId !== 'W-owner'`), while the shared CDL roadside gate still applies to the owner with the published farm-exemption radius (`:266-304`). `workerSkillFactor` returns neutral 1 for the owner because no worker record exists (`engine/workforce.ts:650-660`), and `workerAvailable` is never invoked on the owner.

## Gate assessment

All seven gates pass for the exemption: exposed once, reachable from a clean opening, executed through real branches, effective (owner may spray/drive without hired certs), observable (qualification view), settled (no phantom fee), repeatable structurally (no runtime probe). No finding raised. The only related defect is the identity collision in **FO-01**, which could attach a hired certificate to a fake `W-owner` worker; that is tracked in stage 5/1, not as a certification-exemption failure.
