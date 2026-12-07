# Stage 2: Specialties

Whether a closed specialty id with a skill floor can be assigned, recovers through training, and actually changes assignment qualification and scheduler capacity.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_workforce action=specialty workerId specialty` (`tools/registry/workforce.ts:213-234`). |
| Reachable | Verified | Worker must be employed and meet the published floor (`engine/workforce.ts:949-957`); `WORKER_SPECIALTIES` has five ids (`:29-35`). |
| Executed | Verified (symbol) | `setWorkerSpecialty` writes the seam (`:958-963`). |
| Effective | Verified | `SPECIALTY_FOR_OPERATION` gates scheduler binding (`engine/scheduler/index.ts:240-262,330-349`); care duties require it (`workforce.ts:251-259`). |
| Observable | Verified | Success returns `minSkill`; failure returns the code and, in roster paths, `enablingTool: train_worker`. |
| Settled | Verified | Specialty persisted on `workerSeams`. |
| Repeatable | Verified | Reassignment overwrites the seam; failed assignment is non-destructive. |

## Trace

- Public tool/action: `manage_workforce action=specialty`.
- Registration/availability: labor domain, `M/A/E`.
- Handler: workforce specialty branch.
- Engine mutation: `workerSeams[workerId].specialty`.
- Scheduler/Night caller: `operatorQualifiedForOperation`.
- Persisted state/invariants: `WorkerSeamState`.
- Observation/alert: `manage_workforce action=status`.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/workforce.ts#setWorkerSpecialty`.
- Evidence class: source-verified.

## Verdict

Partially functional. The specialty is real and gates work, but it qualifies machine operations without the named `equipment_training` safety certificate (CW-03).
