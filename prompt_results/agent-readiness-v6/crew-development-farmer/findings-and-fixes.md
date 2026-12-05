# 55 Findings and fixes (severity-ranked)

No Critical or High findings in current source. Resolved-since-prior-audit (historical prompt notes, re-verified source): **CW-01** — `setSpendLimit` now rejects `> MAX_SPEND_AUTHORITY_CENTS` with `AUTHORITY_EXCEEDED` (`workforce.ts:839-841`). **CW-03** — `nextDutyCompletionId`/`uniqueNoticeId` + interval guard (`workforce.ts:265,703-800`).

## Medium

### CW-55-A1 — Spend authority checks different principals at delegation vs scheduler activation; `APPROVAL_REQUIRED` has no recovery hint
- Evidence (source-verified): delegation checks manager (`delegation.ts:704`), scheduler checks operator (`scheduler/index.ts:376`); undefined limit = unlimited (`workforce.ts:933`); delegation handler maps enabling tools for 4 codes but not `APPROVAL_REQUIRED` (`registry/delegation.ts:313-321`); cost compared is acres proxy (`max(5000, acres*1800)`), never actual order cost.
- Exact fix: in `src/farmbench/engine/delegation.ts#delegateWorkOrder`, check **both** manager and workerId limits (or document operator as sole principal and check it in both places); in `src/farmbench/tools/registry/delegation.ts` invoke, add `result.code === 'APPROVAL_REQUIRED' ? { enablingTool: 'manage_workforce', reason: 'raise spend_limit or reassign to owner' } : {}`. Optionally state proxy units ("estimated delegated cents") in `delegatedJobCostCents` result data.
- Regression (+): manager limit 10000c, operator unlimited, 10-acre order (proxy 18000c) → delegation returns `APPROVAL_REQUIRED` with `enablingTool: manage_workforce`; after `spend_limit` raise, same call OK. Regression (−): owner-delegated order with operator limit 10000c, 10 acres → still `APPROVAL_REQUIRED` (operator check) and scheduler does not bind it next tick.

### CW-02 — Specialty qualifies for mapped operations without any named safety certificate (except spray)
- Evidence (source-verified): `operatorQualifiedForOperation` requires specialty+skill floor for till/plant/harvest/haul/milking/flower (`scheduler/index.ts:359-373`); only spray (`:385-390`) and long-haul CDL (`:391-405`) check certs. Historical still-open per prompt notes.
- Exact fix: add a published `CERT_REQUIRED_FOR_OPERATION` map in `src/farmbench/engine/scheduler/index.ts` (e.g. equipment_training for plant/harvest/till, livestock_safety for milking) consulted in `operatorQualifiedForOperation` after the specialty check; surface missing cert in delegation handler as `OPERATOR_NOT_QUALIFIED` with `enablingTool: manage_workforce` (already mapped) plus `missingCertification` in data.
- Regression (+): raised-skill machine_operator with equipment_training cert binds plant order. Regression (−): same hand without cert → `operatorQualifiedForOperation=false`, `delegate_work_order` returns `OPERATOR_NOT_QUALIFIED`, no scheduler progress, work order stays queued with notice.

## Low

### CW-55-C1 — `train_worker` cert branch prechecks training cost (12500c) for a 6000c exam; description contradicts code
- Evidence: `registry/labor-training.ts:31` description says cert not granted here; `:54` cash precheck uses `TRAINING_COST_CENTS`; `:62-110` actually delegates to `attemptCertification` (6000c).
- Exact fix: move the `TRAINING_COST_CENTS` precheck into the non-cert branch (after line 111) and check `CERT_EXAM_COST_CENTS` in the cert branch; fix description to "with `certification`, runs the seeded exam…".
- Regression (+): cash=10000c, `train_worker{certification:cdl}` → exam runs (charged 6000c). Regression (−): cash=5000c with cert → `INSUFFICIENT_FUNDS` with `requiredCents:6000`, no ledger posting, attempts unchanged.

### CW-55-O1 — `get_worker_performance` unknown worker returns OK/null
- Fix: in `registry/labor-performance.ts:118-149`, return `UNKNOWN_WORKER` when worker undefined (keep OK shape when employed-but-unseamed).
- Regression (+): known worker still OK with report. Regression (−): unknown id → `UNKNOWN_WORKER`, no state change.

### CW-55-O2 — Worker whole-record split; `manage_workforce status` omits certs and spend limit
- Fix: add `certifications: worker.certifications ?? []` and `spendLimitCents: seam?.spendLimitCents ?? null` to status data in `registry/workforce.ts:247-260`.
- Regression (+): certified hand status shows cert + limit. Regression (−): hand without seam shows `certifications: []`, `spendLimitCents: null` (not undefined).

### CW-55-S1 — `SKILL_TOO_LOW` from specialty assignment names no enabling tool
- Fix: in `registry/workforce.ts:229-233` failure data, add `enablingTool: 'train_worker'` when `assigned.code === 'SKILL_TOO_LOW'`.
- Regression (+): under-floor worker → error carries `train_worker`; after training to floor, assignment OK. Regression (−): unknown specialty stays `VALIDATION_ERROR` without misleading hint (or with valid list).

### CW-55-R1 — `verify_task` accepts caller-chosen `reviewerId`
- Evidence: handler `registry/delegation.ts:82-94`; engine re-validates (`delegation.ts:309-339`) so impact is Low (single-agent trust boundary).
- Exact fix (defence in depth): drop `explicitReviewer` override; derive reviewer solely as task.managerId ?? ORG_OWNER_ID. Keep data echo.
- Regression (+): manager with autoVerify still reviews own task. Regression (−): passing `reviewerId` of a non-manager foreman → reviewer treated as owner/manager per derivation, `NOT_TASK_MANAGER`/`FOREMAN_NOT_AUTHORISED` as appropriate, no review recorded.

### CW-55-R2 — Performance scored-once guard is lexicographic task-id order
- Evidence: `worker-performance.ts:250-255` skips `task.id <= lastScoredTaskId`.
- Exact fix: store a scored-task id *set* (bounded, e.g. last 64 ids) on the seam instead of a high-water string, or stamp `scoredAtTick` per task.
- Regression (+): tasks scored in any id order each fold once. Regression (−): replaying Night twice folds nothing twice (EWMA unchanged on second pass).

## Proposed regression suites (not run)
`tests/unit/agent-readiness-v6-crew-authority.test.ts`, `-crew-cert-first.test.ts`, `-crew-scores.test.ts` — each pairing the +/− scenarios above through `invokeTool` on `--seed 1` opening state. None were executed in this audit.
