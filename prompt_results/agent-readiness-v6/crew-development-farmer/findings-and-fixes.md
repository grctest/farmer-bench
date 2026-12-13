# Findings and fixes - crew-development farmer

Ranked, source-verified against current source. No runtime probe.

Counts: **Critical 0, High 0, Medium 3, Low 5**.

Prior ids (CW-*, CD-*) were historical hints only. CW-01 (`setSpendLimit` enforces `MAX_SPEND_AUTHORITY_CENTS`) and CW-03 (duty interval guard + `uniqueNoticeId`) re-derive as resolved. CW-02 re-derives as open (F-CW-01).

---

## F-CW-01 - A machine specialist reaches scheduler qualification without a named safety certificate (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (`:331-400`).
- Why: for every mapped operation except spray and haul, the gate is specialty + skill floor only (`:355-375`). `equipment_training` and `livestock_safety` exist as earned certificates (`src/farmbench/engine/workforce.ts#CERT_EXAM_IDS`, `:1148-1155`) but no machine operation requires them. A `machine_operator` at skill 0.6 can bind and run a combine or tractor with no safety credential, while spray work demands two certificates.
- Exact fix: in `operatorQualifiedForOperation`, require the matching safety certificate for mapped machine operations (e.g. `equipment_training` for `machine_operator`, `livestock_safety` for livestock chores) from `worker.certifications`, returning `OPERATOR_NOT_QUALIFIED` with `enablingTool: manage_workforce action=certify`.
- Positive regression: a hand with specialty + floor + certificate binds and completes the order.
- Negative regression: the same hand without the certificate is refused at booking and at every tick with no state mutation and a recovery hint.

## F-CW-02 - Manual `run_round` has no interval guard and can double-pay a duty (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/workforce.ts#runDutyRound` (`:496-554`) versus the Night guard in `#advanceStandingDuties` (`:678-679`).
- Why: the Night pass refuses before `intervalDays` elapse, but the manual round never reads `lastDoneDay`/`intervalDays`. Repeating `run_round` on the same duty in one day pays `CARE_TASK_SPECS[task].costCents` and appends a completion each time (ids are unique, so nothing dedupes). A careless agent drains cash and inflates completion history.
- Exact fix: apply the same absolute-ordinal interval predicate in `runDutyRound` before payment, returning `DUTY_NOT_DUE` with `enablingTool: manage_workforce action=gaps`.
- Positive regression: a due duty completes once, pays once and stamps `lastDoneDay`; a second same-day call is refused with no ledger entry.
- Negative regression: the Night pass still completes the same duty exactly once.

## F-CW-03 - Hire-to-role spends the hire cost, then reports specialty failure without rollback or a recovery hint (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/workforce.ts` hire branch (`:53-91`).
- Why: the priced `hire_worker` handler runs first (cash spent, worker added). If `setWorkerSpecialty` fails (`SKILL_TOO_LOW` for a low-skill candidate, `:75-90`), the tool returns the failure code with the post-hire state. The caller was charged and no `enablingTool` names `train_worker`.
- Exact fix: check the candidate's skill against the specialty floor before hiring, or return a partial-success envelope `{hired: true, specialtyAssigned: false, enablingTool: 'train_worker'}` with the post-hire state.
- Positive regression: a candidate below the floor is refused before any cash moves.
- Negative regression: a qualified candidate is hired and specialized in one call.

## F-CW-04 - `SKILL_TOO_LOW` specialty rejection names no recovery tool (Low)

- Evidence class: source-verified.
- Exact location: `workforce.ts:970-972` (engine) and `tools/registry/workforce.ts:229-233` (tool data is only `{workerId, specialty}`).
- Why: the documented recovery is `train_worker`, but the rejection does not say so while sibling rejections carry `enablingTool`.
- Exact fix: add `enablingTool: 'train_worker'` to the `SKILL_TOO_LOW` data.
- Positive regression: the agent reads the hint, trains, then re-assigns.
- Negative regression: an unknown worker still returns `UNKNOWN_WORKER` with `enablingTool: hire_worker` and no misleading specialty hint.

## F-CW-05 - `manage_workforce status` unknown-worker rejection omits the enabling tool (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/workforce.ts:240-241`.
- Why: every other lookup path names where to go; this one returns a bare code.
- Exact fix: add `enablingTool: 'get_hire_market'` (or `hire_worker`) to the data.
- Positive regression: a stale id points the agent at the market.
- Negative regression: a valid id returns the status payload unchanged.

## F-CW-06 - `APPROVAL_REQUIRED` from delegation names no recovery path (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/delegation.ts:726-731`; tool mapping `src/farmbench/tools/registry/delegation.ts:307-315`.
- Why: the real recovery is `manage_workforce action=spend_limit` (raise the foreman/worker limit) or delegating as the owner, but the refusal carries no `enablingTool`.
- Exact fix: add `enablingTool: 'manage_workforce action=spend_limit'` to the `APPROVAL_REQUIRED` tool data.
- Positive regression: the agent raises the limit and retries successfully.
- Negative regression: a limit above `MAX_SPEND_AUTHORITY_CENTS` is still refused.

## F-CW-07 - Night roster completion records care without charging the published task cost (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/workforce.ts#advanceStandingDuties` (`:729-731`) versus `#runDutyRound` (`:521-530`).
- Why: the manual round pays `CARE_TASK_SPECS[task].costCents` before `recordCareTask`, but the Night pass only records care (including the health delta). The same duty therefore has different material economics depending on who triggers it.
- Exact fix: charge the task cost through the same `pay` helper in the Night path (or document the wage-inclusive basis and drop the manual charge).
- Positive regression: a Night-completed duty posts the same task cost as a manual round.
- Negative regression: a no-show posts no task cost and keeps the existing unpaid-wage adjustment.

## F-CW-08 - `train_worker` description contradicts its certification branch (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/labor-training.ts` description (`:30-31`) versus handler (`:64-114`).
- Why: the description says a named certification "requires ... manage_workforce(action=certify)", but supplying `certification` runs the same seeded exam from this tool (same fee, same cooldown).
- Exact fix: say the tool may run the exam when `certification` is supplied, and that no credential is granted without it.
- Positive regression: a caller passing `certification` sees the exam fields (`examPassed`, `costCents`).
- Negative regression: a plain training call still returns only skill/cost.

---

## Not filed (checked and cleared)

- Spend-limit cap: enforced (`workforce.ts:860-862`).
- Duty duplicate completion/notice ids: interval guard plus `uniqueNoticeId` (`workforce.ts:276-286`, `:678-679`).
- Exam cooldown, attempt cap, duplicate credential: enforced before the fee.
- Task double-scoring: numeric-id high-water mark (`worker-performance.ts:288-293`).
- Caller-forged skill, certification, reliability or review values: scores and credentials live on persisted seams; the tools derive them from state.
