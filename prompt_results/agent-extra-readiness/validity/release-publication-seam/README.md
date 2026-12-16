# Release publication seam audit

Lens: a season report cannot be published without V1-V9 and with thin
dominance evidence.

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
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The release workflow is wired and fail-closed on the validity collection and on
dominance at the V7 minimum. The season-report path is not: `writeSeasonReport`
gates only when a validity report is handed to it, `collectSeasonEvidence`
collects V3/V6/V7 but not V1/V2/V4/V5/V8/V9, and neither path calls
`validityReleaseReport` for the report itself.

## Sources read

`lat.md/season-workflows.md#Reports`,
`lat.md/scripts-and-tooling.md#Calibration and release`; code:
`scripts/release.ts`, `src/farmbench/season/reports.ts`,
`src/farmbench/validity/gates.ts`, `src/farmbench/cli.ts`.
