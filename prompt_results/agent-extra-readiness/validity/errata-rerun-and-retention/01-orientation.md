# 1. Orientation

## What the design documents promise

Read for this pass: `lat.md/validity.md#Publication gates`,
`lat.md/validity-evidence.md#Baselines`,
`lat.md/validity-evidence.md#Errata and retention`,
`lat.md/season-workflows.md#Reports`, and
`lat.md/season-workflows.md#Cost and closure reporting` (plus `README.md`).

The documents state the policy the agent is supposed to work inside:

- `lat.md/validity-evidence.md#Errata and retention` — `ERRATA_VERSION_POLICY`
  sets `overwriteHistoricalEvidence: false` and `requiresRerunForRuleChange:
  true`; `assertReplacementOnlyForHarnessError` allows replacement only for a
  failed `harness_error`, on the same seed, linked by `replacementOfRunId`, with
  the original evidence retained.
- `lat.md/season-workflows.md#Cost and closure reporting` — a `harness_error`
  needs a started-or-finished same-seed replacement; `replaceHarnessFailedAttempt`
  never changes the seed.
- `lat.md/season-workflows.md#Reports` — `buildSeasonLeaderboard` filters through
  `isRankable`; `writeSeasonReport` persists the lower-ranked report.

## What the running agent can actually see

- `get_validity_status` (`src/farmbench/tools/registry/observe.ts:386`) is a
  read-only orientation tool that returns `gateIds`, `strictGateIds`,
  `schemaRollout`, `authority`, `catalogProvenance` and a `publicationCommand`
  string. **It does not expose the errata/rerun policy, the no-overwrite rule,
  retention rules, or the replacement policy.**
- A dispatcher agent has no tool at all for `farmbench publish`, errata
  registration, or replacement: those are CLI/operator surfaces, not the
  registry surface.
- `farmbench season` (the public season command) has no `--changed-rules` or
  `--rerun-evidence` flag (`src/farmbench/season/cli.ts:124` usage string).

## Status

- Evidence class: `source-verified` (docs + tool registry).
- Finding: the no-overwrite and rerun policies are documented for a human
  operator, but not surfaced to a playing agent. See
  [findings-and-fixes.md](findings-and-fixes.md) F5.
