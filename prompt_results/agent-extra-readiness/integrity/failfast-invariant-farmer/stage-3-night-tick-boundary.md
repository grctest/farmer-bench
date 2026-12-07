# Stage 3 — Night tick boundary

Does the multi-phase Night settlement drive a hub check after its batched
mutations?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Hub runs at Night close | Yes | `src/farmbench/engine/facade.ts:333-338` (`validate = validateAlways || phase === 'night'`) |
| Hub runs inside `runTick` | Yes by default | `src/farmbench/engine/tick.ts:116-118` (`options.validate ?? true`) |
| Scheduler commits validate | Yes | `src/farmbench/engine/scheduler/index.ts:1460` |
| Non-Night phases validated in run loop | No by default (documented tradeoff) | `facade.ts:296-300,333-338` |
| Agent-triggered `end_phase` still checked | Yes | `dispatcher.ts:1518-1535` |

## Per-stage trace

- **Tool/schema:** `end_phase` / `end_day` advance the clock.
- **Registration/availability:** always available during the run.
- **Handler:** `endPhase` assembles the standard system set and calls `runTick`.
- **Engine mutation:** all sixteen tick systems run in canonical order
  (`CANONICAL_SYSTEM_ORDER`, `tick.ts:33-50`).
- **Scheduler/Night caller:** Night phase triggers the full settlement set; the
  scheduler itself calls `assertStateInvariants(next)` at `scheduler/index.ts:1460`.
- **Persisted state/invariants:** Night-close hub scan; the docstring calls the
  scan O(state) and intentionally Night-only to keep small ticks cheap.
- **Observation/alert:** a thrown invariant error surfaces through the tool
  result if the tick was triggered by a tool call.
- **Ledger/NAV:** finance Night settlement is covered by the same scan.
- **Source symbol:** `src/farmbench/engine/facade.ts#endPhase`,
  `src/farmbench/engine/tick.ts#runTick`.
- **Evidence class:** source-verified.

## What works

Night close runs the complete hub exactly once per day over the whole state,
including every subsystem. Direct `runTick` callers get the hub by default.

## What is broken or missing

`endPhase` deliberately skips the hub on sunrise/afternoon/evening unless
`validateAlways` is set (see F-FF-03 in `findings-and-fixes.md`). This is an
internal cadence tradeoff, not an agent-visible hole: the dispatcher checks the
tool result of `end_phase` afterwards.

## How to fix

No change required for agent operations. If every-phase validation is desired,
set `validateAlways` or keep `options.validate` true for `endPhase`.
