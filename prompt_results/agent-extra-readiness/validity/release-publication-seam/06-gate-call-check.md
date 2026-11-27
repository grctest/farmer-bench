# Stage 6 — Gate call check

The evaluator exists and works, but the report and release paths never call it. This is the core seam defect.

## All live callers of `validityReleaseReport`

Repo-wide grep (source + scripts + tests) yields:

| Caller | Kind | Drives publication? |
|---|---|---|
| `src/farmbench/validity/gates.ts:238` | declaration | — |
| `src/farmbench/validity/evidence.ts:81` (`validityEvidenceComplete`) | published helper | No — helper has no live caller beyond `src/farmbench/public/ops-validity.ts:14` re-export |
| `src/farmbench/validity/evidence.ts:89` (`missingEvidenceSections`) | published helper | No — only re-exported at `ops-validity.ts:12` |
| `scripts/validity-gates.ts:105` (CLI evidence-file mode) | operator script | Reports/exits, but outside season/release |
| `scripts/validity-gates.ts:175` (`runSelfCheck`) | operator script | Result stored in `release` field but ignored by `pass` (`:186-193`) |
| `scripts/validity-gates.ts:293` (`runCollection`) | operator script | Yes for that script only: exits 1 when `report.publishable` is false (`:309`) |
| `tests/unit/validity/g2-integration.test.ts:213` | test | — |

**Absent from:** `src/farmbench/season/reports.ts`, `src/farmbench/season/cli.ts`, `scripts/release.ts`, `src/farmbench/cli/commands/leaderboard.ts`, and every tool handler.

`RELEASE_COMMANDS` (`scripts/release.ts:28-41`) contains no `validity:gates` step, and `runReleaseWorkflow` (`:44-82`) does not import the gates module. Caller chain for release: `package.json#release → scripts/release.ts#main:133 → runReleaseWorkflow:134 → RELEASE_COMMANDS:64 → writeReleaseJson:80 → dist/release.json` — the gate is never on this chain.

## Probe results

- `R1`/`R2`: executed release steps contained no validity/dominance/publish command; result `dryRun:true`, `ok:true`.
- `S1`: `validity:gates --self-check` produced `release.publishable:false` (V1,V2,V3,V4,V5,V8 all false; V6,V7,V9 true) yet top-level `pass:true` and process exit 0. The gate result is advisory inside self-check.
- `G1`: `validity:gates <evidence.json>` with all gates passing except thin dominance produced `publishable:false`, V7 failing with `strategies=23; seeds=2; obviousRiskFreeDominant=false`, and CLI exit 1 — proving the evaluator itself is live and correct **when invoked**.

## Works

- `validityReleaseReport` fails closed: every missing evidence section returns `pass:false` (`src/farmbench/validity/gates.ts:186-235`, `missing():483-485`).
- Independent verifiers and fail-closed comparison are implemented (`gates.ts:89-97`, `:335-368`).

## Broken / missing

- The publication decision is never made where publication happens. The docs' "Evidence over claims" principle (`lat.md/design-decisions.md:37-41`) holds only inside `validity-gates`, not in the season report or release workflow.
- `validityEvidenceComplete` and `missingEvidenceSections` are published-but-unwired helpers — a second dead seam on top of `collectSeasonEvidence`.

## Fix

Import `validityReleaseReport` into `src/farmbench/season/reports.ts` (or a new `season/publication.ts`) and call it in both `buildSeasonReport` and `writeSeasonReport`; import it into `scripts/release.ts` and make `RELEASE_COMMANDS` include a `validity:gates --collect` step that must exit 0 before any publish. Make `runSelfCheck` include `release.publishable` in its `pass` and exit code. Wire `validityEvidenceComplete`/`missingEvidenceSections` into the new readiness tool from `01-orientation.md`.
