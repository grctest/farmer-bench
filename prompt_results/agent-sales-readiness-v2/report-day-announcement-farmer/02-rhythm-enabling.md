# Stage 2 — Rhythm enabling

**Question:** does `manage_markets action=enable` call `enableMarketRhythm`, and
is rhythm on in a default `--seed 1` run?

## What the source shows

- `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
  `case 'enable'` returns `enableMarketRhythm(state)` with `data: { enabled: true }`.
- `src/farmbench/engine/market-rhythm.ts#enableMarketRhythm` is idempotent: it
  returns the same state when `extendedSystems.marketRhythm` already exists and
  otherwise stamps `{ appliedReports: [] }`.
- `src/farmbench/runner/dispatcher.ts#createSession` calls `enableMarketRhythm`
  on every session and records `marketRhythmEnabledBy` as `preexisting` or
  `createSession`. The scripted driver (`src/farmbench/runner/scripted.ts`) and
  the provider session both build sessions, so a normal `--seed 1` run has the
  seam.
- A raw `createRun` state has no seam, and
  `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` returns the
  state untouched without it. This matches `lat.md/events-markets.md` ("opt-in,
  but `createSession` stamps automatically, so only raw runs that never enter a
  session keep the default hash").

## Verdict

**Works with a caveat.** The named suspect ("off by default") is only true for
raw engine states; every session-backed run, including the scripted reference,
is opted in. No fix needed, but the distinction must be stated.

## Evidence

Source-verified: `registry/market-rhythm.ts`, `engine/market-rhythm.ts#enableMarketRhythm`,
`runner/dispatcher.ts#createSession`, `runner/scripted.ts` (session creation).
