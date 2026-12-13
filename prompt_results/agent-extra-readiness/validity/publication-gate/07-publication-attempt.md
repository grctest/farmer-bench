# Stage 7 - Publication attempt

Try to publish with a missing verifier through the public tool surface; is the artifact actually withheld?

## Intended contract

`lat.md/validity.md#Publication and validity`: `evaluatePublicationGate` refuses to publish without verifiers. `lat.md/cli-and-operations.md:15`: `validity`/`publish` call the publication gate, and "`publish` is an explicit dry run that emits no artifact."

## What works

- `farmbench publish <evidence.json>` routes to `evaluatePublicationGate` and exits 2 with "publish refused: ..." when `allowed` is false (`src/farmbench/cli.ts:273-286`); `farmbench validity` exits 1 (`:285`).
- A missing season seed yields a null seed commitment (`production-verifiers.ts:68-74`), so V1 fails and publication is refused. A missing archive mapping yields null archive roots, so V3 fails.
- `--board` is optional in the parser, but `evidenceFromInput` injects V10 with count 0 when no board is given (`publish-gate.ts:149-161`), so V10 fails unless `--board` is supplied. This is fail-closed.
- The `--profile` parameter is never read from the CLI, so no publication attempt can accidentally require strict gates (`cli.ts:276-279`).

## What is broken or missing for an agent

1. **No artifact is ever emitted, even on success.** On `allowed`, the CLI returns `{...decision, emitted: false, note: 'publication approved; no artifact emitted by this dry-run CLI'}` (`cli.ts:287-299`). An agent that "publishes" gets a JSON decision, not a published run or leaderboard entry. The prompt's question "is the artifact actually withheld?" has a stronger answer: there is no artifact to withhold.
2. **Strict profile is unreachable.** `evaluatePublicationGate(args, environment, profile = 'default')` (`publish-gate.ts:47-51`) has no caller passing `'strict'`; the CLI passes two arguments (`cli.ts:276-279`) and no script or test references the profile (grep of `isStrictReleaseProfile`/`STRICT_RELEASE_GATE_IDS` finds only `gates.ts`, `publish-gate.ts`, `evidence.ts` and the public barrel).
3. **Undocumented but accepted flags.** `--secret`, `--public-payload`, `--season-seed-salt` are parsed (`publish-gate.ts:206-218,252-263`) but absent from the CLI usage (`cli.ts:45-46`).
4. **Exit codes differ between the two commands for the same refusal** (publish 2 vs validity 1), which is easy for an agent to mis-handle.

## How to fix

- Either implement real publication (write a leaderboard/season entry with the decision) or rename the command to `publish-check` and document that no artifact exists.
- Thread a `--strict` flag through `runCli` into `evaluatePublicationGate`.
- Document the accepted flags in `HELP`, and align exit codes.

## Evidence class

Source-verified. Runtime not re-probed.
