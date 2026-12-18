# Stage 2 - Rhythm enabling: does `manage_markets action=enable` call `enableMarketRhythm`, and is rhythm on in a default `--seed 1` run?

**Verdict: WORKS for session-backed runs; the tool action itself is a no-op for agents, and raw engine runs still lose the effect (named suspect seam, mitigated).**

## What the docs promise

`lat.md/events-markets.md` §Market report rhythm: rhythm is opt-in, `enableMarketRhythm` is the single stamping helper with two entry paths - the `manage_markets` `action: 'enable'` call and `createSession`, which stamps every session and records `marketRhythmEnabledBy` (`preexisting` or `createSession`). `lat.md/design-decisions.md` §Immutable state describes the same seam as an immutable copy, and notes the session-backed state hashes differently from a raw `createRun` state.

## What the code does

- `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`, `case 'enable'`: returns `{ state: enableMarketRhythm(state), code: 'OK', data: { enabled: true } }`.
- `src/farmbench/engine/market-rhythm.ts#enableMarketRhythm` (lines 183-192): if `state.extendedSystems?.marketRhythm !== undefined` it returns the **same state**; otherwise it adds `marketRhythm: { appliedReports: [] }`.
- `src/farmbench/runner/dispatcher.ts#createSession` (lines 418-426): computes `marketRhythmEnabledBy` from seam presence, sets `entryPath` to `'session'` when it had to stamp (otherwise `'raw'`), and calls `enableMarketRhythm(run.state)` unconditionally. The metadata is disclosed in operator telemetry (dispatcher lines 657-658, 745-746), not hashed.
- `src/farmbench/engine/facade.ts#createRun` never calls `enableMarketRhythm` (no import of market-rhythm in the facade).
- CLI drivers all pass through `createSession`: `src/farmbench/cli/commands/run.ts#runRunCommand` routes `scripted_farm_year` to `src/farmbench/runner/scripted.ts#runScriptedFarmYears` (session created at `scripted.ts` line 198) and the default `noop_loop` to `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (session at line 74). The scored AI path is `src/farmbench/season/attempt.ts#executeAttempt`, which creates its session at line 511.

## What works

- In every agent-facing run (`--seed 1` included) the seam is present before the first tool call, so `advanceMarketRhythmNight` never short-circuits (see stage 5).
- Stamping is idempotent and returns the identical state when already present, so identity caches stay valid.
- `marketRhythmEnabledBy` / `entryPath` disclose how the seam arrived.

## What is broken or missing for an AI agent

- **F5 - the enable action is dead for agents, and there is no disable.** Because `createSession` stamps first, `manage_markets action=enable` always takes the early return in `enableMarketRhythm`: it reports `enabled: true` without changing state. The agent cannot inspect a disabled state, cannot opt out, and the docs' "opt-in" is really "forced on in sessions". Enabling mid-year also silently loses any report day already passed that year (the applied marker is never written and there is no catch-up).
- **F6 - raw engine runs silently lose report days.** A run created with `createRun` and ticked without a session has no seam; `advanceMarketRhythmNight` returns state unchanged (market-rhythm.ts line 200) with no notice or alert. The session layer is the only thing keeping the mechanic alive, so the named suspect seam is mitigated rather than removed.
- **F17 (info) - opening-hash divergence.** In `executeAttempt`, the managed run is opened with `run.state` (attempt.ts lines 496-509) before `createSession` stamps a copy; the persisted opening snapshot and the session's opening state therefore differ by the `marketRhythm` key. Replay/resume re-creates a session and stamps again, so it is self-consistent, but any comparison of the stored opening hash against a live session's opening hash will differ. It is disclosed in `lat.md/design-decisions.md` but easy to trip over.

## How to fix

- Stamp the seam in `createRun` (or resolve it in run config) so the engine and the session agree, and treat `createSession` as a backfill for restored legacy states (F6, F17).
- Add `action: 'disable'` and make `enable` report the observable effect (`changed: true|false`, next report) instead of a constant (F5).
- If rhythm is meant to be mandatory for scored runs, say so in the docs and drop the "opt-in" wording.

## Evidence

- `src/farmbench/runner/dispatcher.ts#createSession` (lines 418-426).
- `src/farmbench/engine/market-rhythm.ts#enableMarketRhythm`.
- `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`.
- `src/farmbench/runner/scripted.ts#runScriptedFarmYears`; `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`; `src/farmbench/season/attempt.ts#executeAttempt`.
- `lat.md/events-markets.md` §Market report rhythm; `lat.md/design-decisions.md` §Immutable state.
