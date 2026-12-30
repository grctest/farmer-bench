# 2. Rhythm enabling

**Question:** does the `manage_markets action=enable` route call `enableMarketRhythm`, and is rhythm state on in a default `--seed 1` run?

## Verdict

**Works.** The tool action calls `enableMarketRhythm` directly. More importantly, every default session (benchmark attempt, scripted year, play) is stamped by `createSession` before the first tool call, so the named suspect seam — "rhythm state optional and off by default" — is not hit by a live session. Only a raw `createRun` state that never enters a session keeps the seam absent; that absence is correct and is what the opt-out test asserts.

## Live callers (source-verified)

| Path | File / symbol | Behaviour |
|---|---|---|
| Tool action | `src/farmbench/tools/registry/market-rhythm.ts:67-72` | `action: 'enable'` → `enableMarketRhythm(state)`, returns `OK {enabled: true}` |
| Session boot | `src/farmbench/runner/dispatcher.ts:425-436` (`createSession`) | computes `marketRhythmEnabledBy` (`createSession` / `preexisting` / `disabled`) and stamps `enableMarketRhythm(run.state)` unless `disableMarketRhythm === true` |
| Seam writer | `src/farmbench/engine/market-rhythm.ts:197-206` (`enableMarketRhythm`) | idempotent; adds `extendedSystems.marketRhythm = { appliedReports: [] }` only when absent |
| Session status | `src/farmbench/runner/dispatcher.ts:477` | persists `marketRhythmEnabledBy` on the session |

`disableMarketRhythm` appears only in `dispatcher.ts:252,426,434` and a unit test (`tests/unit/engine/market-rhythm.test.ts:369`); no production caller disables rhythm. The AI benchmark session builder in `src/farmbench/season/attempt.ts:510-522` calls `createSession` with default options.

## Fixed-seed probe (`--seed 1`)

From `probe-dispatcher-report-sale.ts` and `probe-report-calendar-365.ts`:

```json
{
  "rawRunRhythmSeam": null,
  "defaultSession": {
    "enabledBy": "createSession",
    "seam": { "appliedReports": [] }
  },
  "calendarEnabled": true
}
```

- `createRun({ seed: '1' })` alone leaves `extendedSystems.marketRhythm` undefined.
- `createSession(createRun({ seed: '1' }))` yields `marketRhythmEnabledBy: 'createSession'` and a persisted `{ appliedReports: [] }` seam.
- Calling `manage_markets { action: 'enable' }` on an already-stamped session is a no-op (same object state); calling it on a raw state would create the same seam.
- The 365-night loop over a raw (un-stamped) state recorded `appliedReports: []`; the same loop over the stamped state recorded all four reports.

## Caveat

The `disableMarketRhythm` option is a real opt-out in `SessionOptions`, so an embedder that passes it would silently lose the announcement effect. No shipped CLI/runner path passes it, so this is an API footgun rather than a live defect (finding F8, informational).

## Evidence class

`runtime-probed` (seed 1 session + calendar + 365-night comparison) + `source-verified` (caller chain and absence of a production opt-out).
