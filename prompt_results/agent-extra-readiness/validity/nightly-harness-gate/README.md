# Nightly harness gate - agentic readiness audit

Audit of one narrow systems lens: **is the seeded nightly validity artifact actually reviewed, and can it block a release on regression?** Every documented guarantee was treated as suspect until a live caller and an observable effect were traced.

- Prompt: `prompts/extra-prompts/validity/11-nightly-harness-gate-farmer.md`
- Repo: `farmer-bench` (read-only audit)
- Evidence basis: **static only** - source, docs and caller chains were read; no test suite, benchmark, nightly sweep or season simulation was executed. Each finding cites a file/symbol pair with its live-caller chain, which the prompt accepts in place of a fixed-seed probe.

## Design docs consulted (reading scope)

| Doc | Section used |
| --- | --- |
| `README.md` (root) | whole file |
| `lat.md/validity.md` | `#Publication gates` (lines 9-11), `#Nightly harness` (13-17), `#Publication and validity` (71-77), `##Default and strict publication profiles` (91-95) |
| `lat.md/validity-evidence.md` | `#Baselines` (7-13), `##Automated evidence assembly` (90-94) |
| `lat.md/scripts-and-tooling.md` | line 63 (release workflow description) |

`plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read.

## Report index

| Stage | Document | Focus |
| --- | --- | --- |
| 1 | [`01-orientation.md`](01-orientation.md) | What an agent can learn about the nightly gate and what blocks a release |
| 2 | [`02-harness-invocation.md`](02-harness-invocation.md) | `validity-gates --nightly`: sample counts, seeds, horizons, drivers |
| 3 | [`03-blocking-report.md`](03-blocking-report.md) | `blocked`, failure groups, exploit samples, seed-set hash, artifact JSON |
| 4 | [`04-regression-probe.md`](04-regression-probe.md) | `--check`, `--require-minimums`, whether `blocked` flips and the script exits nonzero |
| 5 | [`05-artifact-wrapping.md`](05-artifact-wrapping.md) | `buildNightlyArtifact`, `reportHash`, consumers of the artifact |
| 6 | [`06-baseline-gate.md`](06-baseline-gate.md) | Baseline regression evidence and whether it feeds V11 via `evaluateValidityGates` |
| 7 | [`07-release-wiring.md`](07-release-wiring.md) | `RELEASE_COMMANDS`, `runReleaseWorkflow`, `dist/release.json` |
| 8 | [`08-evidence-and-settlement.md`](08-evidence-and-settlement.md) | Does a fixed-seed regression produce an observable release block? |
| - | [`findings-and-fixes.md`](findings-and-fixes.md) | All 16 findings ranked by severity with exact fixes |

## Verdict in one paragraph

The nightly harness itself is real: `runNightlyHarness` executes 20,000 randomized examples, two driver seeds across the ten day-granularity drivers (each run twice), exploit samples, the metamorphic suite and an engine end-to-end sample, and folds them into a structured `BlockingReport`; `buildNightlyArtifact` wraps it with a canonical `reportHash`. But the artifact is never compared with a committed baseline: `--check` exists and has no caller on the release path, no committed nightly artifact exists, `nightlyEvidenceFrom` drops the report and seed-set hashes before V11 sees them, and V11's `baselinePass` is computed from the very report it is supposed to judge. Worse, the release workflow cannot reach its own `nightly-gate` step: `validity-gates --collect` force-fails V11 and V13 because harness collection is off there, and the later `validity-publish` step cannot pass V10 without a board. On the current code the nightly gate is therefore advisory at best and unreachable in practice.

## Finding counts

| Severity | Count |
| --- | --- |
| Critical | 1 |
| High | 3 |
| Medium | 7 |
| Low | 5 |
| **Total** | **16** |

See [`findings-and-fixes.md`](findings-and-fixes.md) for ids, caller chains and fixes.
