# Release publication seam audit

Lens: **a season report cannot be published without V1-V9 and with thin dominance evidence.**

Persona: an AI agent playing one fixed-seed 365-day season through the public tool
surface, writing the season report, and then trying to publish it while V1-V9
gates are failing and dominance evidence is at its default.

Constraints for this run (operator brief): read-only audit, **no tests, test
suites, benchmarks or season simulations were run**; every claim is traced
statically through docs, source symbols and live-caller chains. The prompt
allows a file/symbol-level live-caller chain in place of a `--seed 1` probe.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Command exposure | [02-command-exposure.md](02-command-exposure.md) |
| 3 Report build | [03-report-build.md](03-report-build.md) |
| 4 Evidence collection | [04-evidence-collection.md](04-evidence-collection.md) |
| 5 Report write | [05-report-write.md](05-report-write.md) |
| 6 Gate call check | [06-gate-call-check.md](06-gate-call-check.md) |
| 7 Dominance-seed probe | [07-dominance-seed-probe.md](07-dominance-seed-probe.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The seam is inverted. The **gated** path (`farmbench publish` /
`scripts/release.ts`) calls `validityReleaseReport`, but it can never pass:
V8 is structurally unsatisfiable while `CALIBRATION_ACCEPTANCE_BLOCKERS` holds
three bands open, and the release workflow never supplies the verifier inputs
V1, V3 and V10 require. The **season report path** (`farmbench season`), which
is the path an agent actually walks for 365 days, writes `report.json` and the
leaderboard with **no** validity report at all: `writeSeasonReport` is called
with `release = undefined` and the report carries no `validity` field. The one
evidence collector that exists (`season evidence`) covers only archive/V6/V7
and is never consumed by the report write or the publication gate.

So: a season report *is* published today without V1-V9, and the only path that
would enforce V1-V9 cannot publish anything.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 2 |
| High | 4 |
| Medium | 8 |
| Low | 4 |
| Info | 1 |

## Method

Scope of docs read, exactly as the prompt defines: every non-test `lat.md` document
(no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**`) plus the root
`README.md`. Code was then traced by symbol: `scripts/release.ts`,
`src/farmbench/season/{cli,reports,manifests,orchestration,attempt}.ts`,
`src/farmbench/validity/{gates,calibration,exploits,production-verifiers,publish-gate,evidence}.ts`,
`src/farmbench/cli.ts`, `src/farmbench/cli/commands/{run,leaderboard}.ts`,
`src/farmbench/runner/results.ts`, `src/farmbench/tools/registry/foundation.ts`,
`scripts/{calibration-report,check-helper-callers}.ts`, and the Elysia season routes.

## Sources read

`lat.md/season-workflows.md#Reports`, `lat.md/scripts-and-tooling.md#Calibration and release`,
`lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/scoring.md#Rankability and validity gates`,
`lat.md/cli-commands.md#Leaderboard and reports`, `lat.md/cli-and-operations.md#Command surface`,
plus the remaining non-test `lat.md` docs and root `README.md`.
