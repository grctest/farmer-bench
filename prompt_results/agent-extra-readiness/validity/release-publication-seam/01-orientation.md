# 01 — Orientation

## Question

Read the reports and release docs; does the agent see the command surface and
the publication preconditions?

## What the docs promise

- `lat.md/season-workflows.md#Reports` says `buildSeasonLeaderboard` ranks only
  rankable manifests, `collectSeasonEvidence` gathers audit evidence and
  `writeSeasonReport` persists the result; `lat.md/season-workflows.md#Reports`
  links to `lat.md/scoring.md#Rankability and validity gates`.
- `lat.md/scripts-and-tooling.md#Calibration and release` documents
  `scripts/release.ts#runReleaseWorkflow` as the ordered release workflow
  (release-metadata … calibration V8 export, `validity:gates --collect`,
  `farmbench publish --evidence`, nightly gate, reference, golden, help, smoke).
- `lat.md/validity.md#Publication and validity` says
  `validityReleaseReport` requires verifiers and that V10's board count is
  taken from `--board`; `lat.md/validity.md#Publication gates` says dominance
  needs at least four strategies and four seeds.

## What the agent can observe

- Tool `get_validity_status` ([src/farmbench/tools/registry/observe.ts:385](/workspace/farmer-bench/src/farmbench/tools/registry/observe.ts:385))
  is reachable at any phase (`phase: '*'`, read-only). Probe
  `probes/probe-orientation.seed1.out` (seed 1) returns `code: OK`, keys
  `gateIds`, `strictGateIds`, `schemaRollout`, `authority`,
  `catalogProvenance`, `publicationCommand`.
- Its `publicationCommand` is `farmbench validity [--profile strict|default]` —
  it does not name `farmbench publish` or `farmbench season evidence`, and it
  exposes no dominance-seed floor, no verifier requirement, and no
  publication-precondition list.
- Tool `get_season_manifest` ([src/farmbench/tools/registry/foundation.ts:1140](/workspace/farmer-bench/src/farmbench/tools/registry/foundation.ts:1140))
  was reachable in the same probe (`code: OK` for `probe-seed1-365`,
  `attemptCount: 2`) after pointing `FARMBENCH_DATA_DIR` at the probe data dir.
  It returns a redacted manifest plus a `rankability` summary (rankable /
  excluded / `MIN_RANKED_ATTEMPTS`), but it reports the real attempts as
  `excluded`.
- `buildObservation` ([src/farmbench/engine/observe.ts:5509](/workspace/farmer-bench/src/farmbench/engine/observe.ts:5509))
  carries no validity/publication seam field at all: the probe found zero
  observation keys matching `valid|publish|gate|season|report|evidence`.

## What is broken or missing for an agent

- The orientation tool names the `validity` command but not the actual
  publication command (`publish`) or the season evidence producer
  (`season evidence`), and it omits V7's four-seed dominance minimum.
- The season-manifest tool is present, but because the current tree cannot
  persist any attempt result (see [08-evidence-and-settlement.md](08-evidence-and-settlement.md)),
  what it reports is the failure state (`attemptCount: 2`, both excluded).
- The docs claim the release workflow runs the validity gates; they do not
  mention that its first validity step currently cannot execute
  (`calibration-report --report-only --evidence-out`, see
  [02-command-exposure.md](02-command-exposure.md)).

## Fixes

- Extend `get_validity_status` in
  [src/farmbench/tools/registry/observe.ts](/workspace/farmer-bench/src/farmbench/tools/registry/observe.ts)
  with `publicationCommand: 'farmbench publish --evidence <file>'`,
  `evidenceCommand: 'farmbench season evidence'`, `dominanceSeedMinimum: 4`,
  and the verifier-requirement map.
- Add the gate id and failure reason to the day observation or the season
  manifest readout so a farmer agent can see whether its season can publish.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed-1 dispatcher)
- Outcome: orientation exists but is incomplete; it does not expose the
  publication preconditions (V7 minimum, verifier requirements, publish command)

