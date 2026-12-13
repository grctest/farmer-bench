# Step 1: illness onset

Docs: `lat.md/community-welfare.md` (Worker injury and seeded temporary
illness). Source: `src/farmbench/engine/labor-system.ts`,
`src/farmbench/engine/systems.ts`, `src/farmbench/engine/tick.ts`,
`src/farmbench/core/rng.ts`.

## Trace

- The labor system is part of the standard tick set (`systems.ts:138-154`,
  `tick.ts:43`), so its Night passes run in every session.
- `rollWorkerIllness` (`labor-system.ts:323-352`) draws
  `uniform(seed, 'labor', day, rngPhaseCoordinate(yearIndex, 'night',
  'worker-illness', worker.id), 0)` and starts an absence only when the draw
  is below `WORKER_ILLNESS_DAILY_RISK` = 0.003 (`:319-321`).
- Duration is a second deterministic draw: 2 +
  floor(draw x `WORKER_ILLNESS_DURATION_DAYS`) = 2-4 days (`:342-351`).
- The roll is only attempted at Night, for employed workers with no existing
  injury or illness (`labor-system.ts:880-882`, `:723-746`).
- `uniform` is stateless and addressed by seed/stream/day/phase-coordinate
  (`core/rng.ts`), so the same seed and worker id reproduce the same draws
  across processes.

## Evidence

Onset is **deterministic for the chosen seed by source construction**. The
exact onset day/worker for `worker-illness-audit-1` was not computed here
because no run was made; a replay with that seed would reproduce it exactly.

Classification: **guarded** (deterministic, seeded, bounded).
