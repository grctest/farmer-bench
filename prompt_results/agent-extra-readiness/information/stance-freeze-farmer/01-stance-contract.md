# Stage 1 — Stance contract

Does `stancePromptLine` render a conduct label only, leaving the rules identical for every
run?

**Yes for the label itself.** `STANCES` is a closed list of eleven labels;
`STANCE_DIRECTIVES` is a static label→sentence map; `stancePromptLine` returns `null` for
`none` and otherwise one sentence prefixed with
`Conduct stance (<label>, label only; the same rules apply to every run):`
(`runner/stance.ts:12-72`). It takes no state, no catalog and no config, so it cannot
change a rule.

The module comment and `ProviderDayOptions.stance` both state the contract: "never alter
rules, tools, prices, or starting state" (`runner/stance.ts:3-8`,
`providers/session.ts:180-181`).

## Where the contract is imperfect

- **`custom` is not custom.** The directive for `custom` says "Follow the
  operator-supplied conduct guidance for this run" (`runner/stance.ts:60`), but no option,
  schema or CLI flag carries operator guidance (source scan for
  `customStance|conductGuidance|stanceGuidance` finds nothing; `ProviderDayOptions` has
  only `stance?: Stance`). Every `custom` run renders the same fixed sentence.
- **The label is not part of the farm state.** `RunProvenance` and
  `runProvenanceFromState` cover difficulty, observability and perturbation only
  (`runner/run-provenance.ts`), and `RunManifest` has no stance field
  (`persistence/run-manifest.ts:17-27`). The stance is carried in `ResultProvenance`
  (`runner/results.ts:203-205`, `551`, `578`) and the attempt record
  (`season/attempt.ts:586`), so a replay/resume from persisted state alone falls back to
  `DEFAULT_STANCE` unless the caller re-supplies it.

## Reachability

Operator surfaces exist: `season/cli.ts:229` passes `settings.stance` into orchestration,
`cli/commands/play.ts:50-53,114-125` accepts `--stance`, and scenario definitions may pin
one (`runner/scenario-library.ts:41`, `698-700`, `783`). All of these feed prompt/evidence
fields, never rules.

**Runtime not re-probed.**
