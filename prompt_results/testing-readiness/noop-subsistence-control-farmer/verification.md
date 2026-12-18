# Verification log - no-op / subsistence control farmer

Environment: Bun 1.4.5 (package pins 1.3.14), Linux x64, current tree. No source,
test, catalog, config or `lat.md` file was modified; only this report folder was
written. Scratch probes are in `/tmp/opencode`.

## Executed (runtime probes)

| Command / script | Result |
|---|---|
| `bun src/farmbench/cli.ts smoke --seed 1` | 4 phases, clock day 2 morning, hash `e4f7b0d0…58e8a` |
| `/tmp/opencode/noop-short-probe.ts` | 8 ticks over 2 days through `createSession`/`end_phase`/`end_day`; bankruptcy null; holding 22,465,978 → 22,362,724c; forced 17,547,578 → 17,445,159c; profit -103,254c; cash 9,857,814c; state hash `38a8ca0f…37152` |
| `/tmp/opencode/noop-sleep-probe.ts` | `end_phase {wake_in_days:2}` from day 1 morning: OK, day 3 morning, 8 ticks, 2 reflections skipped, `wakeReason: completed`, `quietDay: true` |
| play session, 4 phases + `get_finance`/`get_upkeep` | cash 10,000,000 → 9,859,407c after one Night; no debt; upkeep deferred count 0 |
| play `end_day` in morning (from the contractor probe) | `NOT_IN_REFLECTION`, enabling tool `advance_one_day` |
| play `reflect` then 4 further `end_phase` calls | after Night, `end_phase` is `PHASE_NOT_ALLOWED` until `end_day` closes the reflection window |

## Attempted and not completed

- `bun src/farmbench/cli.ts run --seed 1 --years 1` (default no-op driver):
  still running after ~23 CPU minutes, then lost when the environment crashed.
  No full-year terminal state, score or band ratio is claimed in this report.

## Source read (not executed)

`runner/dispatcher-scripted.ts`, `engine/tick.ts`, `engine/facade.ts`,
`engine/finance-system.ts`, `engine/upkeep.ts`, `engine/scoring.ts`,
`runner/lifecycle-drivers.ts` (bands), `runner/play.ts`,
`runner/dispatcher.ts` (phase/reflection guard), `engine/observe.ts`
(crewHint), `persistence/run-store.ts` (exports), `validity/baselines.ts`,
`validity/capabilities.ts`, `cli/commands/run.ts` (persistence branch),
`tests/golden/noop-run.test.ts` and `tests/golden/canary-hashes.ts` (read only -
the golden suite was not run).

## Not run (forbidden or out of scope)

- `bun test`, golden tests, coverage, the `check` chain, benchmark scripts.
- Any live model provider.

## Limitations

- Short-window probes cannot establish a full-year terminal outcome or band
  ratio; the band finding is derived from source, not measured.
- Turkish/other locale checks are irrelevant here; seed 1 was the only seed
  used for the no-op probes.
