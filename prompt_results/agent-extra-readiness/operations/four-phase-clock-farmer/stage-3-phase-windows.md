# Stage 3: Phase windows

Are `PHASE_WINDOWS` boundaries enforced so a phase begins and ends at the documented tick?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `phaseWindow`, `isInteractivePhase` exported |
| Reachable | Yes | Dispatcher, providers, capacity, phase-advance |
| Executed | Yes | Round budgets and window hours read every phase |
| Effective | Yes | Phase identity is one tick per `PHASES` entry |
| Observable | Yes | `clock.phase` in observation |
| Settled | Yes | Phase persisted in clock |
| Repeatable | Yes | Fixed `PHASES` tuple |

## Trace

- Definition: `PHASES = ['morning','afternoon','evening','night']`
  (`src/farmbench/engine/clock.ts:4`); `PHASE_WINDOWS` (`clock.ts:20-49`) gives morning
  06–12 (5 rounds), afternoon 12–17 (4), evening 17–21 (4), night 21–06 (0, non-interactive).
- Boundary enforcement: each phase is exactly one tick; `advancePhase` walks `NEXT_PHASE` and
  rolls morning at the day boundary (`clock.ts:60-65,118-130`). There is no hour→phase mapping;
  the hour fields are consumed only by capacity window math
  (`src/farmbench/engine/scheduler/capacity.ts:458-465` via `phaseWindow`).
- Round budget live callers: `src/farmbench/runner/dispatcher.ts:189-193,1004-1019`,
  `src/farmbench/runner/phase-advance.ts:147`,
  `src/farmbench/providers/session.ts:382-387`, `src/farmbench/providers/prompt.ts:514`.
- Interactivity live callers: `dispatcher.ts:1153-1173` (Night gate),
  `capacity.ts:461` (field hours).
- Source symbol: `PHASE_WINDOWS` (`clock.ts:20`).
- Evidence class: source-verified.

## Verdict

Functional. Windows begin/end on tick boundaries because a phase *is* a tick; the published
hours drive capacity, and `interactive`/`maxRounds` are enforced at the dispatcher. No finding.
