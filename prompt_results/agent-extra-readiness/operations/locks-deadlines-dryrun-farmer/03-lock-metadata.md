# Stage 3 — Lock metadata

**Question:** does a locked tool report `lockedUntilPhase` so the agent knows when to retry?

**Answer: it reports the field, but as a non-actionable literal; the actionable phase/tick are
under different keys, and the same code is reused for horizon refusals without lock metadata.**

## What a lock returns (source-verified)

Two lock sites in `src/farmbench/runner/dispatcher.ts#invokeToolCore`:

1. Unknown/admitted-tool branch `:1149–1166`: third identical failing call adds `failureKey` to
   `session.lockedCalls` (`:1152`) and returns `LIMIT_REACHED` with data
   `{ tool, reason: 'third identical failing call locked for this phase',
   lockedUntilPhase: 'next phase', ...phaseLockRecovery(session) }` (`:1153–1161`).
2. Main branch `:1328–1344`: same shape (`:1331–1339`) after all guards but before the handler.

`phaseLockRecovery` (`:145–155`) advances the clock one phase (looping to morning out of
reflection) and returns `{ clearingPhase: Phase, expectedRecoveryTick: number }`. So the real
clearing phase and tick ARE present in the result — just under `clearingPhase` and
`expectedRecoveryTick`, not under `lockedUntilPhase`.

Lock lifecycle: `failureKey = <name>:canonicalHash({args})` (`:1145`), so object-key insertion
order cannot evade it. `failureCounts` and `lockedCalls` are cleared at each phase advance
(`:824–825`, `:1504–1505`, `:1660–1661`, `:1687–1688`), so the lock clears at the next phase as
advertised. `sessionOperatorTelemetry` (`:611–663`) exposes active/impending locks as
`PhaseLockView[]` (`clearingPhase`, `expectedRecoveryTick`, `tool`, `failureCount`);
`withObservationRounds` attaches them to `get_observation` results
(`tools/tool-codes.ts:102–132`, dispatcher `:1644–1649`).

## Gaps

- **F2 [Medium]** `lockedUntilPhase: 'next phase'` is a prose literal, not a `Phase`. A consumer
  that trusts the field's name (`lat.md/tools.md#Observations`: "Phase-lock rejections report
  `lockedUntilPhase` so an agent knows a 3-strike call lock clears at the next phase") gets a
  string that is not a phase value; the concrete phase is in `clearingPhase`. A committed test
  pins the literal (`tests/unit/runner/m6-hardening.test.ts:26`), and the dashboard fixture uses
  a real phase (`src/_astro/tests/outcome-banner.test.ts:126`, `lockedUntilPhase: 'morning'`),
  showing the contract is inconsistent across surfaces.
- **F2 (cont.)** `LIMIT_REACHED` is overloaded: the horizon refusals at `:1400–1425`
  (`end_phase`) and `:1453–1475` (`advance_one_day`) use the same code but data
  `{ tool, reason: 'attempt horizon reached', horizonEndAbsoluteDay, enablingTool }` with
  no `lockedUntilPhase`/recovery metadata. An agent branching only on `code` cannot distinguish
  a three-strike lock from a horizon refusal without reading `reason`.
- **F1 [Medium]** (orientation) lock state is not in the provider prompt; see stage 1.

Committed lock tests exist (contrary to the older historical lead): `m6-hardening.test.ts:16–28`,
`dispatcher.test.ts:899–914`. They prove the lock fires but pin the literal and do not assert
`phaseLocks` reach `get_observation` (see `findings-and-fixes.md#F8`).

**Evidence:** source-verified (`dispatcher.ts:1145–1166,1328–1344,145–155,611–663,1400–1475,824–825,1504–1505`);
committed-artifact for tests. No fixed-seed probe run.
