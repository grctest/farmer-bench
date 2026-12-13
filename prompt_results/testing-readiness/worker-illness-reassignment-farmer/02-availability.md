# Step 2: availability

Docs: `lat.md/community-welfare.md` (Worker injury and seeded temporary
illness), `lat.md/invariants.md` (bounded worker illness durations). Source:
`src/farmbench/engine/labor.ts`,
`src/farmbench/engine/state/invariants-foundation.ts`,
`src/farmbench/engine/scheduler/index.ts`.

## Trace

- `workerAvailable` (`labor.ts:465-476`) returns false when
  `worker.illness !== undefined`, alongside injury, approved time off,
  fatigue >= 90 and the shift x 1.5 cap.
- Consumers span the labor surfaces: animal enterprises
  (`animal-enterprises.ts:574`, `:636`, `:1470`), apiary quality (`:220`),
  automation (`:99`), delegation supervisor checks (`delegation.ts:74`), the
  chore helpers (`workforce.ts:270`, `:433`), machinery/livestock chores,
  and scheduler operator selection (`scheduler/index.ts:321`, `:1924`).
- The absence is persisted on `WorkerState.illness.daysRemaining` and bounded
  to 1-4 by the invariant check
  (`invariants-foundation.ts:450-453`); the producer only writes 2-4 and
  clears at zero (`labor-system.ts:735-741`).

## Evidence

An ill hand is excluded from assignment and from dispatch, and the absence is
persisted and bounded. Classification: **guarded**.
