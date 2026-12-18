# Evidence assembly completeness - audit index

Prompt: `prompts/extra-prompts/validity/15-evidence-assembly-completeness-farmer.md`
(evidence-assembly-completeness farmer).

Repo: `/workspace/farmer-bench` (FarmBench).
Audit lens: an evidence bundle is complete only when every section is present and every
release path honors that completeness - live, observable and correct.

## Method and scope

Static-only audit, per operator constraints: no tests, benchmark suites or season
simulations were run. Each finding cites a file/symbol pair and its live-caller chain
(caller included); the fixed-seed probe the prompt suggests was replaced with the
symbol-level caller trace, which the prompt allows as an alternative form of evidence.

Design docs read (per prompt section 1): `lat.md/validity.md`,
`lat.md/validity-evidence.md` (fully), plus the root `README.md` and the relevant sections
of `lat.md/architecture.md`, `lat.md/scripts-and-tooling.md`,
`lat.md/cli-and-operations.md`, `lat.md/season-workflows.md`, `lat.md/simulation.md` and
`lat.md/design-decisions.md`. The `plans/`, `deferred/`, `lat.md/tests/**` and
`lat.md/.cache/**` docs were not read.

Code walked: `src/farmbench/validity/{evidence,gates,publish-gate,production-verifiers,
capabilities,disclosure,reference-sample,engine-exploits,baselines,counterfactual}.ts`,
`scripts/{validity-gates,release,release-check,calibration-report}.ts`,
`src/farmbench/{cli.ts,season/cli.ts,season/reports.ts}` and the dashboard
`src/_elysia/app/src/{validity-summary.ts,routes/runs.ts}`.

## Documents

| File | Stage |
| --- | --- |
| `01-orientation.md` | Does the agent see the mandatory set (V1-V9 + V13)? |
| `02-assemble.md` | `buildValidityEvidence` with a partial input: absence preserved? |
| `03-automated-collection.md` | Which sections `collectAutomatedValidityEvidence` fills and skips |
| `04-completeness-check.md` | `validityEvidenceComplete`: mandatory sections and passing verdicts |
| `05-missing-section-report.md` | `missingEvidenceSections`: specific gate ids and their consumers |
| `06-partial-probe.md` | One section removed via `--collect --base`: does the release block? |
| `07-release-wiring.md` | Does `runReleaseWorkflow` consult evidence completeness? |
| `08-evidence-and-settlement.md` | Observable publication block vs advisory record |
| `findings-and-fixes.md` | Severity-ranked findings with exact file/symbol fixes |

## Finding counts

**Critical 4, High 5, Medium 8, Low 4** (plus 4 Info entries recording verified
non-defects).

The headline: `validity:gates --collect` can never exit 0 (V6 evidence/verifier mismatch,
V13 executed-coverage verifier null), the release consumes a base evidence file no tool
produces, and the release publish step can never pass strict (V10 without a board, V12
without a producer). The per-stage documents explain each link of those chains and
`findings-and-fixes.md` gives the concrete fix for each.
