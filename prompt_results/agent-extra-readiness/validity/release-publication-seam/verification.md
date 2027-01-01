# Verification

Re-verification on 2026-12-30 against the current `src/`, `scripts/` and
`lat.md/` tree, including fixed-seed (`--seed 1`) probes.

## Source anchors checked

| Anchor | Resolved | Live caller(s) |
|---|---|---|
| `scripts/release.ts#RELEASE_COMMANDS` | yes | `runReleaseWorkflow` (`release.ts:295`), `runReleaseCheck` (`release-check.ts:84`) |
| `scripts/release.ts#runReleaseWorkflow` | yes | `scripts/release.ts:575` (`import.meta.main`), tests |
| `src/farmbench/season/reports.ts#buildSeasonLeaderboard` | yes | `buildSeasonReport` (`reports.ts:352`), `runLeaderboard` (`cli/commands/leaderboard.ts:65`), `routes/seasons.ts` |
| `src/farmbench/season/reports.ts#collectSeasonEvidence` | yes | `runSeasonCli` (`season/cli.ts:302`), `runSeasonEvidenceCli` (`season/cli.ts:537`) |
| `src/farmbench/season/reports.ts#writeSeasonReport` | yes | `runSeasonCli` (`season/cli.ts:373`), exports (`public/ops-season.ts`) |
| `src/farmbench/validity/gates.ts#validityReleaseReport` | yes | `season/cli.ts:323`, `publish-gate.ts:128`, `scripts/validity-gates.ts:149/410/706`, `validity/evidence.ts:435` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | observation consumers; probe covers it |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | registry schema bridge; no seam-relevant keys |
| `src/farmbench/runner/results.ts#NavBreakdownSchema` | yes | `validateRunResultRecord` (`results.ts:469`) |

## lat.md references checked

- `lat.md/season-workflows.md#Reports` — resolved; describes reporting but not
  the settlement schema drift.
- `lat.md/scripts-and-tooling.md#Calibration and release` — resolved; describes
  the release sequence (`RELEASE_COMMANDS` order matches source).
- `lat.md/validity.md#Publication gates` and `#Publication and validity` —
  resolved; four strategies/four seeds and verifier requirements documented.
- `lat.md/cli-commands.md#Leaderboard and reports` — resolved.

## Fixed-seed probes

All raw probes and outputs are under [probes/](probes/).

| Probe | Command / script | Observed |
|---|---|---|
| Season 365-day | `bun run farmbench season --provider mock --seed 1 --runs 1 --days 365 ...` | exit 1; attempts `harness_error` (`Invalid run result record: ... additional properties`); then `ENOENT ... /results` |
| Schema drift | `probes/probe-schema-drift.seed1.ts` on that manifest | extra keys `fieldTileNavCents`, `npcCapacityAdjustmentCents`; validation fails |
| Season evidence floor | `farmbench season evidence --dominance-seeds 3` | exit 2, `--dominance-seeds must be a positive safe integer.` |
| Season evidence 4 | `farmbench season evidence --dominance-seeds 4` | exit 1, `ENOENT ... /results` |
| Dominance module probe | `probes/probe-dominance-seam.seed1.ts` | collector throws `<4`, accepts `4`; V7 fails 1–3, passes 4; seeds 5 mismatches production verifier |
| Report module probe | `probes/probe-report-seam.seed1.ts` | excluded-only leaderboard throws; non-publishable writer throws; no-validity writer writes |
| Orientation, seed 1 | `probes/probe-orientation.seed1.ts` | `get_validity_status` OK (gate ids + `farmbench validity`); `get_season_manifest` OK; observation has no seam keys |
| Publish gate | `farmbench publish --evidence probes/probe-evidence-minimal.json` | exit 1, `allowed:false`, V7 pass, V1/V2/V3/V4/V5/V6/V8/V9/V10/V11/V13 fail |
| Calibration step | `bun run calibration:report -- --report-only --evidence-out ...` | exit 1 (`--report-only is for console inspection`) |
| Season tests | `bun test tests/unit/season/orchestration-report.test.ts tests/unit/engine/enh-slice-24b.test.ts` | 12 pass / 4 fail (same schema error) |

## Timed-out probes (recorded, not counted as passes)

- `bun run validity:gates --collect` — SIGTERM after 300 s (no verdict
  captured; source review used instead for the V10 verifier gap, F4).
- `bun run farmbench run --driver scripted_farm_year --seed 1` — SIGTERM after
  120 s.

## Summary

- Source anchors checked: 9; missing: 0.
- Live callers for all prompt-named helpers: found (none dead).
- `validityReleaseReport` zero-caller: no.
- Fixed-seed seasons that reached a settled result: 0 (blocked by schema drift).
- Publication seam verdict: fail-closed gate logic exists and is called, but the
  end-to-end fixed-seed path is blocked before settlement; two adjacent paths
  bypass the gate.

## Implementation verification (2027-01-01)

Commands run for the implemented fixes and their results:

| Command | Result |
|---|---|
| `bun prompt_results/.../probes/probe-nav-schema.seed1.ts` | pass — seed-1 score validates; `fieldTileNavCents`/`npcCapacityAdjustmentCents` present |
| `bun test tests/unit/season/orchestration-report.test.ts` | 7 pass / 0 fail (was 4 schema failures) |
| `bun test tests/unit/season/release-publication-seam.test.ts` | 5 pass / 0 fail (F2, F6, F7, F8, F10 regressions) |
| `bun test tests/unit/zz-todo-v3-contracts.test.ts -t "season report leaderboard equals"` | 1 pass / 0 fail |
| `bun prompt_results/.../probes/probe-dominance-production.seed1.ts` | pass — 5-seed sweep recomputes `seeds=5`, V7 `recomputed=match` |
| `bun run calibration:report -- --evidence-only --evidence-out /tmp/rps-probe/cal8.json` | exit 0, artifact written |
| `bun prompt_results/.../probes/probe-orientation.seed1.ts` | pass — exposes `dominanceSeedMinimum`, preconditions, `publicationCommand`, `evidenceCommand` |
| `bunx biome check <touched files>` | no errors on touched files (pre-existing warnings only) |

Environment-limited (not failures): the full 365-day seed-1 season and
`bun run validity:gates --collect` were not re-run; a scoped `tsc --noEmit`
also exceeded 150 s and was terminated.

