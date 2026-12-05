# 02 · Rhythm enabling — does `enableMarketRhythm` exist as a tool action, and is it on by default?

**Verdict: PARTIAL — on in every session/agent run; off in raw engine runs** `[source-verified]`

## The tool action exists

`manage_markets` (domain `markets`, phase `M/A/E`, order 114)
`src/farmbench/tools/registry/market-rhythm.ts:20-100`:

- `action=enable` → `enableMarketRhythm(state)`, returns `{enabled: true}`
  (`:40-45`). Idempotent: returns state unchanged if already present
  (`engine/market-rhythm.ts:71-80`).
- `action=calendar | bid | weight` — see audit 02 stage 01 and audit 03.

## Default state in a `--seed 1` agent run: ON

`createSession` stamps rhythm before building systems and records provenance:

```ts
const marketRhythmEnabledBy = run.state.extendedSystems?.marketRhythm === undefined
  ? 'createSession' : 'preexisting';
const stampedState = enableMarketRhythm(run.state);
```
`src/farmbench/runner/dispatcher.ts:440-448`. Session builders all route through
it: personas, scripted driver, lifecycle drivers, play
(grep `createSession(` in `src/farmbench/runner` — 8 call sites). An agent
playing through the dispatcher therefore never needs `action=enable`.

## Default state in a raw engine run: OFF (the suspect seam, relocated)

`enableMarketRhythm` has exactly two production callers (dispatcher stamp +
tool above; grep-verified). `buildStartingState` does not stamp it
(`engine/scenario.ts:799-809` extendedSystems carries only wellbeing +
ownerLifecycle), and `advanceMarketRhythmNight` returns state unchanged when
`marketRhythm === undefined` (`engine/market-rhythm.ts:88`). Any harness that
ticks systems directly (`createRun` + `runTick` without `createSession`) runs a
365-day year with **no report effect and no warning**. Lat acknowledges the
split: "only raw runs that never enter a session keep the default hash"
(`lat.md/events-markets.md:51`).

## Fix pointer

F-02 in `findings-and-fixes.md`: stamp in `buildStartingState` (or facade
`createRun`) so the seam is on unless explicitly opted out, with the hash-change
noted; keep `marketRhythmEnabledBy` recording.
