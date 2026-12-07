# Stage 3: Dry-run survival

Does `invokeDryRun` still produce a preview without mutating during Night?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `dry_run: true` on allowlisted domains |
| Reachable | No at Night | Night gate rejects before handler |
| Executed | No at Night | See trace |
| Effective | n/a | Never reached |
| Observable | No | No preview envelope |
| Settled | n/a | Preview only |
| Repeatable | n/a | - |

## Trace

- Dry-run owner: `invokeDryRun` clones state and args with `structuredClone`, runs the tool on the
  clone, and returns the original `state` with a digest/changes preview
  (`src/farmbench/tools/dry-run.ts:27-57`). It is side-effect free by construction.
- Wrapper: `withDryRun` dispatches to `invokeDryRun` when `args.dry_run === true`
  (`dry-run.ts:59-68`).
- Night gate: `invokeToolCore` checks `!isInteractivePhase(clockPhase) && !rejectionRead && name
  !== 'end_phase' && name !== 'end_day'` (`src/farmbench/runner/dispatcher.ts:1153-1173`).
  For a mutating tool `rejectionRead` is false, and `dry_run` is not in the exemption list, so
  the call is rejected with `PHASE_NOT_ALLOWED` before `tool.invoke` (and thus `invokeDryRun`)
  is ever reached (`dispatcher.ts:1456`).
- Documentation intent: `lat.md/simulation.md` "Phase clock" states dry-run previews remain
  callable at Night.
- Source symbol: `invokeDryRun` (`dry-run.ts:27`), night gate (`dispatcher.ts:1153`).
- Evidence class: source-verified.

## Verdict

Broken. The preview path is correct in isolation but unreachable at Night for mutating tools.
See MEDIUM finding F02-1.
