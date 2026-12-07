# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the hub gates
every mutation, or is the hub cosmetic?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Fixed-seed season is supported | Yes | runner seed plumbing, `--seed`; see `lat.md/simulation.md#Determinism` |
| 365-day horizon is supported | Yes | `clock.day` bounded 1..365 (`invariants.ts:1234-1235`) |
| Runtime probe of a 365-day year | **Not performed** | no dispatcher probe authorized; no `bun test` |
| Hub gates tool mutations | Yes (source) | `dispatcher.ts:1520` |
| Hub gates Night settlement | Yes (source) | `facade.ts:333-338` |
| Hub gates persisted reads | Yes (source) | `snapshot-storage.ts:344` |

## Per-stage trace

- **Tool/schema:** full public tool surface.
- **Registration/availability:** standard system set.
- **Handler:** agent work orders, sales, finance.
- **Engine mutation:** sixteen systems per phase.
- **Scheduler/Night caller:** Night settlement.
- **Persisted state/invariants:** snapshot round-trips.
- **Observation/alert:** rejections visible in the transcript.
- **Ledger/NAV:** terminal NAV at year end.
- **Source symbol:** `src/farmbench/engine/tick.ts#runTick`,
  `src/farmbench/engine/facade.ts#endPhase`.
- **Evidence class:** source-verified; **runtime not re-probed**.

## What works

Source arithmetic and call-graph evidence show the hub is on every
agent-visible mutation path; it is not cosmetic.

## What is broken or missing

The prompt's requested fixed-seed `--seed 1` dispatcher probe could not be run in
this environment (no shell/test execution authorized). Therefore the 365-day
runtime claim is **not verified**, only source-verified.

## How to fix

Run the authorized dispatcher probe with seed 42 (or `--seed 1`) over 365 days
and record the transcript evidence; until then treat this stage as
"Not verifiable at runtime".
