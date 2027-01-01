# 5. Replay probe

## Contract
`runReplayProbe` requires explicit operator authorization and compares the two replay digests (`lat.md/cli-commands.md#Replay, timeline, and diff`).

## Evidence
- Code: `src/farmbench/cli/commands/replay.ts#runReplayProbe` replays one frame twice, compares `probeDigestsMatch`, and emits `kind: run_replay_probe`.
- Code: `runReplay` gates it with `if (process.argv.includes('--probe')) return runReplayProbe(...)` — it reads the **process** argv, not the parsed `options` passed by `runCli`.
- Command: `bun src/farmbench/cli.ts replay /tmp/fb-cli/run --probe` → **exit 2**, stderr `replay requires exactly one run directory`.
- Reason: `src/farmbench/cli.ts` parses `--frames/--resume/--offset/--limit/--until-day/--strict` only; any other flag fails `if (flags.length !== 0)` before `runReplay` is reached.

## What works
- The probe implementation exists and would require explicit `--probe`.

## Gaps
- **P1**: `--probe` is unreachable through the documented CLI surface. The router rejects the flag; the `process.argv` check also bypasses injected arguments, so programmatic `runCli(['replay', dir, '--probe'])` can never reach it either.
- The probe is not listed in the `--help` usage text.

## Fix
- Add a `probe` option parsed in `src/farmbench/cli.ts` (e.g. `flags.includes('--probe')`), reject `--probe` combined with `--frames`/`--resume`/`--diff`, pass it through to `runReplay`, and replace `process.argv.includes('--probe')` with the option. Add `--probe` to `HELP`.

