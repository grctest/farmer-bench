# Stage: score floor and persistence

Docs: `lat.md/scoring.md#NAV and outcomes`, `#Rankability and validity gates`,
`lat.md/validity.md`, `lat.md/runner-scripts.md`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `scoreFarmRun`, `snapshot` |
| Reachable | Yes | dispatcher result reports `navCents`/`finalHash` |
| Executed | Yes | `snapshot(session.run)` in the no-op loop (`dispatcher-scripted.ts:102-103`) |
| Effective | Yes | dual-basis NAV always returned |
| Observable | Yes | `navCents`, `finalHash` |
| Settled/durable | **No** for the no-op CLI | README:32 states no scored run archive is created |
| Repeatable/economical | Yes | deterministic hash |

## Per-stage trace

- **Engine read:** `scoreFarmRun` scores opening vs terminal on the
  policy-selected basis and always returns both
  `holding` and `forced` (`scoring.ts:1031-1091`).
- **Basis selection:** bankrupt → forced, otherwise holding
  (`facade.ts:400-405`).
- **Score floor:** with no revenue and ongoing fixed costs, `profitCents =
  terminal − opening` should be ≤ 0; `profitable = profitCents > 0`
  (`scoring.ts:1091`). The exact value is **not re-probed**.
- **Persistence:** `runDispatcherNoopYears` returns
  `{seed, steps, finalHash, navCents}` only (`dispatcher-scripted.ts:99-110`);
  it does not write a run archive, and README:32 confirms the no-op `run`
  command creates no scored archive.
- **Source symbol:** `src/farmbench/engine/scoring.ts#scoreFarmRun`,
  `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`.
- **Evidence class:** source-verified (persistence gap); committed-artifact
  for the scripted reference baseline (not the no-op).

## Notes

- `docs/reference/scripted-year-baseline.json` is the scripted driver's
  reference, not the no-op's, so it is context only (per the prompt).
- The no-op result carries no `bankruptcyReason`, so a caller cannot tell a
  bankruptcy stop from a horizon stop (F-10-03).
