# Stage 3 — Skills, certifications and training

The foreman is an ordinary worker for skills and certifications: the same specialty, skill-floor and training paths apply, and earning sprayer/WPS certifications does not unlock spray/harvest delegation because the blocklist is a separate check.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Skill factor | `workerSkillFactor` `workforce.ts:1158-1185` (skill bonus, performance, fatigue debit) - applies to the foreman as a worker |
| Hire skill | `hireWorker` (`labour-management.ts:22`) with catalog bands; skill range documented by `hire_worker` (`tools/registry/labor.ts:316-324`) |
| Training | `trainWorker` (`labour-management.ts:514`), `manage_workforce` actions |
| Certifications | `CERT_EXAM_IDS`/`attemptCertification` in `workforce.ts`; hired certs tracked on `WorkerState.certifications` (`labor.ts:89`) |
| Blocklist independent of certs | `delegateWorkOrder` checks `foremanCanAssignOrder` before any qualification (`delegation.ts:722-724`); binding rejects a foreman operator for spray/harvest (`scheduler/index.ts:318-321`) |
| Specialty gates | `SPECIALTY_FOR_OPERATION`, skill floors (`scheduler/index.ts:326-400`) |

## Trace

- Public action: `manage_workforce` (train, exam), `delegate_work_order`.
- Handler: `tools/registry/workforce.ts`; `labour-management.ts`.
- Engine mutation: `WorkerState.skill`, `certifications`, `training`.
- Scheduler/Night: qualification gates at binding and tick.
- Persisted state/invariants: cert ids validated against the catalog.
- Observation/alert: `get_workforce_status` certification and training fields.
- Ledger/NAV: training/exam costs.
- Evidence: source-verified.

## Findings

None. Certification cannot bypass the foreman blocklist.

## Verdict

**Fully functional.**
