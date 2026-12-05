# Stage 2 — Certification

Gate verdict: **Partially functional** (source-verified).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `hire_worker` certifications=... | labour entries | rejects non-empty certs | worker created w/ `certifications: []` | wage Night | labour.workers | error w/ enablingTool manage_workforce | hiring cost | tools/registry/labor.ts:498-514 | source-verified | Pass (anti-forge) |
| `train_worker` certification=... | labor-training order 95, M/A/E | delegates to exam if cert named, else +0.1 skill | skill/cert or fee+cooldown on fail | n/a | workers, workerSeams.certAttempts/nextAttemptDay | examPassed, SKILL_CAPPED | 6,000c exam / 12,500c train | tools/registry/labor-training.ts:61-111 | source-verified | Partial |
| `manage_workforce action=certify` | workforce order 98.1, M/A/E | `attemptCertification` | same exam path | n/a | same | same | 6,000c | tools/registry/workforce.ts:262-283 | source-verified | Partial |
| Activation gates | activate_work_order | specialty/skill/PPE/spray/CDL checks | binds or rejects | scheduler | workOrders | PPE_REQUIRED etc w/ enablingTool | order costs | tools/registry-work-order-activation.ts:482-599 | source-verified | Pass w/ notes |

## Trace

- **Caller authority closed at hire:** `hire_worker` rejects any non-empty
  `certifications`/`certs` array (labor.ts:500–513) with
  `enablingTool: 'manage_workforce'`; new workers start `certifications: []`
  (619). Source-verified pass — the persona cannot declare credentials.
- **Exam:** `attemptCertification` (engine/workforce.ts:964) allowlists
  `CERT_EXAM_IDS` (1111–1118: sprayer_applicator, wps_handler, cdl,
  equipment_training, livestock_safety, vet_assistant) — a superset of
  `SAFETY_CERTIFICATIONS` (engine/safety.ts:61–66). Unknown id →
  `UNKNOWN_PRODUCT` (974, odd code but specific). Duplicate →
  `ALREADY_CONTAINED` (977, misleading code — Medium/Low). Attempts capped
  `MAX_CERT_ATTEMPTS=12` (51, 983); failure stamps `nextAttemptDay`
  (+7 days, 52/1055) and early retry returns `CERT_RETRY_COOLDOWN` before
  charging (989–1008). Cash checked (1009), fee posted
  professional_fees/cash (1012–1028), pass roll seeded
  `bernoulli(..., 'labour.cert', day, cert:worker, attempts)` (1046–1053).
  Pass grants cert + skill +0.1 cap 2 (1079–1093).
- **Dispatcher commit semantics (key trace):** on failure the engine returns
  `ok:false` **with the charged, attempt-counted, cooldown-stamped state**
  (1054–1076). `invokeToolCore` commits `result.state` even for non-OK codes
  (dispatcher.ts:1743), invariants permitting — so failure is not free and
  cooldown is real in single calls. In `invokeBatch`, any non-OK restores the
  pre-batch snapshot (dispatcher.ts:1849–1850), so a failed exam inside a
  batch is rolled back free — an exploitable inconsistency (Low/Medium).
- **Pass-probability authority:** `CERT_EXAM_BASE_PASS_PROB=0.7` scaled by
  `worker.skill / WORKER_SPECIALTIES.machine_operator.minSkill` for *every*
  cert (1043–1045) — sprayer/wps exams key off the machine-operator floor.
  No per-cert skill floor exists. Medium.
- **Enforcement parity (live callers verified):**
  - Spray: activation requires specialty + skill (work-order-activation.ts:482–500),
    applicator respirator stock for every spray binding incl. owner (528–544),
    plus label/WPS gates upstream in spray creation (field-work description
    lines, source-verified name only).
  - Haul/CDL: `cdlGateForHaul` with state-derived distance
    (registry-work-order-activation.ts:553–594); caller `distanceKm` echoed
    as ignored. `evaluateWorkSafety` (engine/safety.ts:71) maps
    spray→sprayer_applicator, pesticide_handling→wps_handler,
    equipment_operation→equipment_training, truck only if cdlRequired.
  - Injured worker: Night roll skips already-injured (labor-system.ts:244)
    and assignment paths check fatigue/availability upstream (not traced
    exhaustively — source-verified for activation specialty/skill/PPE/CDL).
- `train_worker` without cert: +0.1 skill for TRAINING_COST_CENTS, cap 2.0,
  `SKILL_CAPPED` refusal (labor-training.ts:47–60,112–156). Note the handler
  returns `state.labour.wagesPayableCents` recomputed as
  `state.labour?.wagesPayableCents ?? 0` while replacing the labour object —
  payroll fields (dueDay/overdue) on `labour` are dropped by this branch
  (137–142 build a fresh `{workers, wagesPayableCents}`). Source-verified
  data-loss risk: `payrollDueDay/YearIndex/OverdueDays/PenaltyAssessed`
  survive only if callers re-add them; here they do not. Medium — payroll
  deadline aging restarts after any plain training call.

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ (single-call; batch rollback caveat) ·
Effective ✓ (certs gate spray/haul/equipment) · Observable — partial
(UNKNOWN_PRODUCT/ALREADY_CONTAINED codes) · Settled ✓ (fee posted once per
attempt; idempotency via callId in dispatcher) · Repeatable — cooldown real
single-call, free in rolled-back batches.
