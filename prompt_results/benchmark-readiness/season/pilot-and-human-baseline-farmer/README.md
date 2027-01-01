# Pilot and human-baseline farmer — audit report

Lens: small pilots report their own instability, human-baseline records stay separate from model ranks, and the human-vs-model comparison is advisory rather than a ranked result.

## Documents

| Stage | Document |
| --- | --- |
| 1. Pilot size | [01-pilot-size.md](01-pilot-size.md) |
| 2. Pilot projection | [02-pilot-projection.md](02-pilot-projection.md) |
| 3. Pilot evaluation | [03-pilot-evaluation.md](03-pilot-evaluation.md) |
| 4. Pilot invariants | [04-pilot-invariants.md](04-pilot-invariants.md) |
| 5. Pilot CLI | [05-pilot-cli.md](05-pilot-cli.md) |
| 6. Human cohorts | [06-human-cohorts.md](06-human-cohorts.md) |
| 7. Curriculum attempt | [07-curriculum-attempt.md](07-curriculum-attempt.md) |
| 8. Human report | [08-human-report.md](08-human-report.md) |
| 9. Generated-at provenance | [09-generated-at-provenance.md](09-generated-at-provenance.md) |
| 10. Human-vs-model view | [10-human-vs-model-view.md](10-human-vs-model-view.md) |
| 11. Read tool | [11-read-tool.md](11-read-tool.md) |
| 12. Evidence | [12-evidence.md](12-evidence.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Pilot sizing, projection, instability evaluation, cohort separation, curriculum auto-grading, the human-only report and the advisory comparison view are all live and behave as documented. The original audit gaps are now enforced: `evaluatePilot` groups by provider+modelKey and rejects duplicate pilot attempts, `pilot-report` verifies the publication manifest by default (with an explicit `--no-verify-archives` diagnostic path), `get_human_baselines` reads the persisted `human-baselines/records.json` store, and a pure kind-classification helper exposes the `derived-from-kind` path without publishing foreign rows. No finding remains blocked.

## Method

- Read `lat.md/season-workflows.md#Pilots and human baselines`, `#Reports`, `lat.md/scoring.md#Rankability and validity gates`, `lat.md/validity.md#Publication gates`, `lat.md/validity-evidence.md#Capabilities and disclosure`, root `README.md`.
- Traced `src/farmbench/season/{pilot,human-baseline,cli}.ts`, `src/farmbench/tools/registry/advanced-systems.ts`.
- Ran an in-process fixed-seed exercise (no live provider): scripted season manifests → pilot, curriculum attempt, human record/report, comparison view and tool lookup.

