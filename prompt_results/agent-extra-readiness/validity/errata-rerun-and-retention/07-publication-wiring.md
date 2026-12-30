# 7. Publication wiring

## Paths that enforce a rule-change rerun

1. **`farmbench publish` / `farmbench validity`**
   `src/farmbench/cli.ts:293` calls
   `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`. It parses
   `--rerun-evidence <path>` and `--changed-rules <csv>` (publish-gate.ts:166-203)
   and sets `rerunFailed = rerun.required && !rerun.pass`; `!rerunFailed` is an
   AND term in `allowed` (line 203), so stale runs refuse publication.
   Probe result is in [03-rule-change-rerun.md](03-rule-change-rerun.md):
   `rerun: {required: true, pass: false}`.
2. **`scripts/release.ts#runReleaseWorkflow`**
   Builds `ReleaseRerunEvidence` from `--changed-rules` and detected engine
   changes, calls `scripts/release.ts#evaluateRuleChangeRerun` (line 277) and
   blocks with `blockedBy = 'rule-change-rerun'` before running any release
   command (line 285). The release wrapper cannot be run from this dirty working
   tree (it requires a clean git tree), but its decision function is a direct
   re-export of the validity function probed above.

## Paths that do not

- **`farmbench season`** (`src/farmbench/season/cli.ts#runSeasonCli`) never calls
  `evaluateRuleChangeRerun`, and the `validity-publish` step inside
  `RELEASE_COMMANDS` passes no rerun flags. The release workflow relies on its
  own pre-check rather than the publish command.
- **`writeSeasonReport`** never consults `ERRATA_REGISTER` or rereun evidence.
- **`ERRATA_REGISTER`** is only read by
  `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` (line
  351), which attaches `errataGateEvidence` as advisory metadata that never
  enters `pass`.

## Discoverability defect

`farmbench --help` (`src/farmbench/cli.ts:49-50`) documents `publish` flags
without `--changed-rules` or `--rerun-evidence`, even though
`publish-gate.ts#positionalPath` recognises them. `lat.md/cli-commands.md`
likewise omits them. An agent or operator following the public surface will not
know how to satisfy the gate.

## Status

- Evidence class: `runtime-probed` (publish gate) + `source-verified`.
- Outcome: the rerun gate is live in two operator paths but not on the season
  report path and not discoverable.
