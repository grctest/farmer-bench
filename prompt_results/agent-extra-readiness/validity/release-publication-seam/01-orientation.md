# Stage 1 - Orientation

Lens: before acting, can the agent see the command surface and the publication
preconditions for a season report?

## What the docs promise

- `lat.md/season-workflows.md#Reports`: "Leaderboards and reports rank only
  rankable manifests and carry validity evidence." It names
  `buildSeasonLeaderboard`, `buildSeasonReport`, `collectSeasonEvidence` and
  `writeSeasonReport` as the report pipeline.
- `lat.md/scripts-and-tooling.md#Calibration and release`: `runReleaseWorkflow`
  runs `RELEASE_COMMANDS` in a fixed order, including
  `validity:gates --collect ... --baseline committed`, a
  `farmbench publish --evidence` publication gate and the nightly gate.
- `lat.md/validity.md#Publication and validity`: `validityReleaseReport`
  requires verifiers; "V10 blocks one-run leaderboards"; `RELEASE_COMMANDS`
  runs validity gates before golden and stops on failure.
- `lat.md/cli-and-operations.md#Command surface`: the router accepts
  `validity`/`publish`, with `--board` for the independent V10 count and
  `--attempts` for the V1 fairness manifest; `publish` is an explicit dry run
  that emits no artifact.

So the documented preconditions an agent should be able to discover are:
V1-V9/V13 (plus V10-V12 in strict mode), a ranked board of at least five
attempts per model, a board file for V10, a season manifest for V1, archive
directories for V3, and a publication decision that is separate from writing
the report.

## What the agent can actually see

| Surface | What it shows | Evidence |
|---|---|---|
| `farmbench --help` | `validity`/`publish` commands with their flags | `src/farmbench/cli.ts` HELP lines 47-48, 67-68 |
| In-session tool registry | one season read: `get_season_manifest` | `src/farmbench/tools/registry/foundation.ts:257-265` |
| Observation (`buildObservation`) | no season, report, validity or dominance field | `src/farmbench/engine/observe.ts` - no release/validity symbols; the only "season" matches are calendar/weather fields (lines 1104, 2066, etc.) |
| Dashboard | release report is **not** stored with a run | `src/_astro/src/game/release-evidence.ts:1-8` ("The release report is produced by the validity CLI and is not stored with a run") |

There is no in-game publication tool: the registry has no `publish`,
`validity`, `release` or `season_report` tool, and the only season-related tool
is the read-only manifest fetch. `get_season_manifest` itself reads
`seasonManifestPath(loadSettings().dataDir, seasonId)` and returns the raw
bundle (`foundation.ts:1044-1061`), so the agent can read attempt records -
including effective `seed` values - but cannot see any gate verdict, dominance
count, or whether its own season would be publishable.

## What works

- The CLI command surface for `validity`/`publish` is registered and documented
  in `HELP`, so an operator-driven agent can discover it.
- `get_season_manifest` does expose the committed attempt bundle, and it returns
  `NOT_FOUND` when none exists instead of inventing one.
- The dashboard is honest about the missing release evidence rather than
  fabricating gate rows (`release-evidence.ts`).

## What is broken or missing for an AI agent

- **M6**: no release/validity state reaches the in-session observation or the
  tool surface, so a full-year agent has no way to see "am I publishable?"
  before it acts. The only place the gates exist is a CLI path the season never
  calls.
- **M4**: `get_season_manifest` discloses effective seeds (see Stage 8 and
  `findings-and-fixes.md#M4`), which is the reverse of hiding the seed until
  disclosure.
- The season CLI's own output envelope does not include a validity summary -
  only `leaderboard`, `totals` and `failures` (`src/farmbench/season/cli.ts:330-357`).

## How to fix

- Add a bounded `readiness`/`publication` view to `buildObservation` (or a
  `get_publication_status` tool) that reports the last `ValidityReleaseReport`
  gate states and the dominance seed count for the current season, sourced from
  the same artifact the publish gate reads; `release-evidence.ts` already maps
  each V-gate to its honest not-published reason.
- Strip `seed`/`baseSeed` from `get_season_manifest` output (or route it through
  `stripPrivateArtifactFields` plus the publication seed set), and verify the
  bundle with the same checks `readSeasonManifest` uses (`foundation.ts:1044`).
- Return the `validity` section in the `season_run` envelope so the command's
  own output names the gate state it did or did not evaluate.

## Live-caller chain (probe substitute)

`runCli('season')` -> `season/cli.ts#runSeasonCli` -> `buildSeasonReport`
(`cli.ts:283`, no `validity` option) -> `writeSeasonReport(reportPath, report,
undefined, {attempts})` (`cli.ts:315`) -> `writeFileAtomic` (`reports.ts:669`).
No node in that chain reaches `validityReleaseReport`.
