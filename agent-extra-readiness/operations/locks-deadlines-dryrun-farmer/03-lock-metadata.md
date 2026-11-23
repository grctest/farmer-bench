# Stage 3 — Lock metadata

## Question

Does a locked tool report `lockedUntilPhase` so the agent knows when to retry?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 25): "Phase-lock rejections report `lockedUntilPhase` so an agent knows a 3-strike call lock clears at the next phase." `lat.md/testing-readiness.md#Guard coverage` (line 11): "3-strike phase locks with `lockedUntilPhase`" hold. `lat.md/simulation.md#Phase clock` (lines 7-11) defines the four real phases `morning`, `afternoon`, `evening`, `night`.

## What works

- Both lock sites emit the field. `dispatcher.ts:948` (unknown-tool branch) and `dispatcher.ts:1138` (registered-tool branch) return `LIMIT_REACHED` with `{ tool, reason: 'third identical failing call locked for this phase', lockedUntilPhase: 'next phase' }`. The probe confirmed the exact payload on the 3rd and 4th calls for both an unknown tool and `scout_field`.
- The metadata reaches the agent unchanged: `rejectedToolEnvelope` → `envelope` (`dispatcher.ts:630-640`, `:587-619`) passes `data` through, and `invokeToolInternal` bounds but does not drop it (`dispatcher.ts:852-859`).
- The lock genuinely clears at the next phase: after `end_phase`, `failureCounts` and `lockedCalls` were both empty and the same call returned `UNKNOWN_TOOL` rather than `LIMIT_REACHED`.

## What is broken or missing for an AI agent

- **`lockedUntilPhase` is a free-text literal, not a phase.** Both sites hard-code `'next phase'`; `PHASES` is `['morning','afternoon','evening','night']` and the probe's `isRealPhase` check was `false`. A text agent can read the English phrase, but a native tool caller cannot parse a tick/phase coordinate or compute "retry at afternoon" — the doc's promise that the agent "knows when to retry" is only loosely met.
- **`lockedCalls` is write-only.** Grep finds assignments/clears at `dispatcher.ts:941,1131,1243,1280,1401,1427,1441` and a snapshot copy in `session-snapshot.ts:86`, but **no read anywhere in `src/` or `scripts/`**. The authoritative guard is `session.failureCounts.get(failureKey) >= 2` at `:939` and `:1129`. Probe proof: after clearing `failureCounts` while `lockedCalls` still held the key (size 1), the "locked" call returned `UNKNOWN_TOOL`, and the locked tool was still advertised.
- The "lock" is really a counter on the current phase; an agent cannot inspect it before acting (stage 1).

## Fix

1. Derive a concrete phase in both branches, e.g. `lockedUntilPhase: advancePhase(session.run.state.clock).phase` (from `src/farmbench/engine/clock.ts#advancePhase`), and type the field as `Phase` rather than `string`.
2. Make `lockedCalls` authoritative: check `session.lockedCalls.has(failureKey)` at `dispatcher.ts:1129` in addition to `failureCounts`, or delete the set and update `session-snapshot.ts` plus `lat.md/testing-readiness.md#Guard coverage` to describe a counter-only lock.
3. Publish the lock in the observation/`availableTools` view (stage 1 fix) so the field is useful before the 3rd call, not only after.

## Evidence citations

`src/farmbench/runner/dispatcher.ts:936-964`, `:1129-1144`, `:1435-1445`; `src/farmbench/runner/session-snapshot.ts:26,86,123`; `src/farmbench/engine/clock.ts#PHASES:4`, `#advancePhase:100`; probes `probe-locks.final.out` (`lockMetadata`, `lockedCallsDeadProbe`, `afterPhaseAdvance`, `lockedRealToolAdvertised`).
