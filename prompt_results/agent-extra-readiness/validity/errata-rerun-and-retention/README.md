# Errata rerun and retention farmer — audit index

**Verdict: Partially functional.** Rule-change reruns are now enforced by the release workflow via `evaluateRuleChangeRerun`, and the replacement helper rejects non-harness failures with a specific non-destructive error. Adapter drift and the published replacement-policy helper remain uncalled by any report/release path, and leaderboards ignore all three policies. Technical support: partial. Economic outcome: not this lens, not re-probed.

Evidence: **source-verified** (direct reads) and **runtime-probed** (inline `bun -e` calls on 2026-11-28). `probes/` holds historical committed-artifact outputs from an earlier audit; they are not proof of current behavior and were left untouched.

## Stage map

| Stage | Document | State |
|---|---|---|
| 1 Orientation | `01-orientation.md` | works |
| 2 Drift detection | `02-drift-detection.md` | helper works, no caller |
| 3 Rule-change rerun | `03-rule-change-rerun.md` | works in release |
| 4 Retention probe | `04-retention-probe.md` | helper library-only |
| 5 Harness replacement | `05-harness-replacement.md` | works, no public tool |
| 6 Report wiring | `06-report-wiring.md` | broken |
| 7 Publication wiring | `07-publication-wiring.md` | partial |
| 8 Evidence and settlement | `08-evidence-and-settlement.md` | partial |

## Resolved since the stale deliverable

- `requiresRerunForRuleChange` now has a live production caller: `scripts/release.ts#evaluateRuleChangeRerun:63-91`, invoked from `runReleaseWorkflow:147-174`. Stale F2 "policy-only" is **fixed**.
- `assertSeasonCloseable`/`replaceHarnessFailedAttempt` enforce same-seed, archived-harness-only replacement on the season close path (docs `lat.md/season-workflows.md#Cost and closure reporting`).
