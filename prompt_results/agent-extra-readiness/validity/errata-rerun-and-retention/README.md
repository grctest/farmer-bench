# Errata rerun and retention audit

Lens: a rule change forces a rerun, and replacement-only retention bounds
published evidence.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Drift detection | [02-drift-detection.md](02-drift-detection.md) |
| 3 Rule-change rerun | [03-rule-change-rerun.md](03-rule-change-rerun.md) |
| 4 Retention probe | [04-retention-probe.md](04-retention-probe.md) |
| 5 Harness replacement | [05-harness-replacement.md](05-harness-replacement.md) |
| 6 Report wiring | [06-report-wiring.md](06-report-wiring.md) |
| 7 Publication wiring | [07-publication-wiring.md](07-publication-wiring.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The release wrapper enforces the rule-change rerun from changed source files
and validates same-seed harness replacements from attempt records. The errata
register's `requiresRerun` is advisory metadata on V9, adapter drift reaches a
decision only through the conditional V12, and the retention helper's
`sameSeed` parameter is actually a season-identity comparison - the record has
no seed field.

## Sources read

`lat.md/validity.md#Publication gates`, `lat.md/season-workflows.md#Reports`,
`lat.md/validity-evidence.md#Baselines` and `#Errata and retention`; code:
`src/farmbench/validity/errata.ts`, `src/farmbench/validity/retention.ts`,
`src/farmbench/validity/bundles.ts`,
`src/farmbench/season/reports.ts`,
`src/farmbench/season/manager.ts#replaceHarnessFailedAttempt`,
`scripts/release.ts`.
