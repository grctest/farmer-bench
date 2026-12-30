# Stage 3 — Skills, certifications and training

## Scope

`workerSkillFactor` and skill ≥0.5 gate haul assignment; `trainWorker` can raise
the driver to threshold; `attemptCertification` / `CERT_EXAM_IDS` can grant a
`cdl` persisted on `WorkerState`; `FARM_CDL_EXEMPT_MILES = 150` applies to
distance; caller cannot forge CDL status.

## Trace

- `src/farmbench/engine/workforce.ts#workerSkillFactor` — multiplier from
  performance/skill/fatigue; **not called in the haul path** (LOG-06).
- `src/farmbench/tools/registry/labor.ts` `train_worker` → `trainWorker`
  (`labour-management.ts`): 12,500 c per +0.1 skill, cap 2.0.
- `src/farmbench/engine/workforce.ts#attemptCertification`: seeded exam (6,000 c,
  base 70% pass, skill-scaled), retry cooldown 7 days, max 12 attempts;
  `CERT_EXAM_IDS` includes `cdl`; grant appends to `worker.certifications` and
  raises skill 0.1.
- `attemptCertification` is reachable through `manage_workforce action=certification`.
- `FARM_CDL_EXEMPT_MILES = 150` in `task-assignments.ts`;
  `haulWithinCdlExemption` converts km → miles (`KM_PER_MILE = 1.609344`);
  `cdlGateForHaul` requires the `cdl` cert when outside radius.
- Hire cannot declare certifications (`VALIDATION_ERROR`); `cdlExemptMiles` is
  ignored at hire and seam values are bounded ≤ 149.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Skill gate at haul | scheduler `HAUL_MIN_SKILL`, specialty | source-verified | Pass |
| `trainWorker` raises skill | `trainWorker` | source-verified | Pass |
| CDL exam grants persisted cert | `attemptCertification`, `CERT_EXAM_IDS` | source-verified | Pass |
| 150-mile exemption applied to distance | `haulWithinCdlExemption` | source-verified | Pass |
| Caller cannot forge CDL | hire rejects certs; seam ≤ 149 | source-verified | Pass |
| CDL gate reachable | all distances ≤ 42 km | source-verified | **Fail — LOG-02** |
| 0.5 haul threshold reachable | specialty floor 0.6 | source-verified | **Fail — LOG-05** |
| `workerSkillFactor` used in haul | not called | source-verified | **Fail — LOG-06** |

**Stage verdict: Partially functional.**
