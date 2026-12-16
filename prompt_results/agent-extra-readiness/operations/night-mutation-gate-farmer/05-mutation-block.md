# Stage 5 — Mutation block

Question: are ordinary mutating tools refused with a clear blocked code at the dispatcher?

## What works

- **source-verified** `runner/dispatcher.ts#invokeToolCore` rejects any non-read-only call when
  `!isInteractivePhase(clockPhase)` and the call is not `end_phase`/`end_day` or reflection,
  with code `PHASE_NOT_ALLOWED`, `reason: 'night is non-interactive; commit actions before end_phase'`,
  and `enablingTool: 'advance_one_day'` (dispatcher.ts:1250-1270).
- **source-verified** the declared-phase gate (`isToolAvailableInPhase`) can also reject a
  mutation with `PHASE_NOT_ALLOWED` earlier, using `declaredPhase` and `enablingTool`
  (dispatcher.ts:1176-1195).
- **source-verified** repeated identical failing calls are locked after two failures
  (`LIMIT_REACHED`, `lockedUntilPhase`), so probing Night is not unlimited.
- **source-verified** reads are exempt; `rejectedToolEnvelope` still records the transcript entry.

## Gaps

- The two `PHASE_NOT_ALLOWED` rejections carry different payload shapes (one has
  `declaredPhase`, the other `reason`), so an agent must handle both.

## Fix

- Normalize both rejection payloads behind one helper with `reason` plus optional
  `declaredPhase`, and echo the current phase in both.
