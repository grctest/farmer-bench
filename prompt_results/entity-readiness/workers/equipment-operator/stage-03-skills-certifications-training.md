# Stage 3 — Skills, certifications and training

Skill is bounded at hire, training raises it, certifications are earned through the paid exam and persisted, and the `machine_operator` specialty floor is consumed at binding. Missing spray certs block in the scheduler, not merely in a notice.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Hire skill bounds | 0.3–2.0, default 1 (`tools/registry/labor.ts:406-436`) | source-verified |
| Training | `trainWorker` (`labour-management.ts:514`), `TRAINING_COST_CENTS = 12_500`, `TRAINING_SKILL_GAIN = 0.1`, `MAX_WORKER_SKILL = 2` (`labour-management.ts:117-130`) | source-verified |
| Skill factor | `workerSkillFactor` (`workforce.ts:1158-1185`) | source-verified |
| Cert exam | `CERT_EXAM_IDS`, `attemptCertification` (`workforce.ts:55-62`), `CERT_EXAM_COST_CENTS = 6_000` | source-verified |
| Cert persistence | `WorkerState.certifications` (`labor.ts:89`) | source-verified |
| Specialty floor | `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6` (`workforce.ts:42`) consumed at `scheduler/index.ts:363-365` | source-verified |
| Spray gate | `scheduler/index.ts:373-398` returns false without both certs | source-verified |
| No phantom certs at hire | `labor.ts:508-522` rejects declared certs | source-verified |

## Trace

- Public action: `hire_worker`, `manage_workforce` (train/exam), work-order binding.
- Handler: labour and workforce registries.
- Engine mutation: `WorkerState.skill`, `certifications`, `training`.
- Scheduler/Night: specialty and cert gates at binding.
- Persisted state/invariants: cert ids validated by the worker invariant.
- Observation/alert: workforce status certification list.
- Ledger/NAV: training/exam costs.
- Evidence: source-verified.

## Findings

None. The cert path is earned, persisted and enforced.

## Verdict

**Fully functional.**
