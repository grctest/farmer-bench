# Release-publication-seam farmer

Audit lens: **a season report cannot be published without V1-V9 and with thin dominance
evidence**.

## Overall verdict

**Partially functional -> Partially functional** (unchanged; every original finding re-confirmed, one Low added).

> **Enhancement pass:** 5 original findings re-verified: 5 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, Low). The release workflow is still gated; the season report writer is still ungated in production; dominance default is still 4.

## Technical result

- `RELEASE_COMMANDS` is exported and executed by `runReleaseWorkflow`
  (`scripts/release.ts:118-190`, `:290-301`).
- `runReleaseWorkflow` stops on the first non-zero step and requires the collected evidence
  to be `publishable` before writing `dist/release.json` (`release.ts:294-312`, `:460-467`).
- `farmbench publish --evidence` routes to `evaluatePublicationGate` and exits non-zero when
  not allowed (`cli.ts:273-306`).
- `writeSeasonReport` throws on a non-publishable validity report **only when one is
  supplied** (`reports.ts:321-330`); `season/cli.ts:245-275` supplies none.
- `collectSeasonEvidence` has no production caller (only tests), so season-collected
  dominance/exploit/archive evidence never reaches the report. Its `pass` is also weaker
  than V6/V7 (NEW-01).
- The prompt's thin-dominance premise is stale: `collectSeasonEvidence` defaults
  `dominanceSeeds = 4` (`reports.ts:299`) and V7 requires `seeds >= 4 && strategies >= 4`
  (`gates.ts:893-897`).

## Economic result

Not assessed. No fixed-seed 365-day season was executed (no dispatcher probe authorized), so
no profitability claim is made.

## Evidence setup

Seed 42, current ruleset, "standard diversified farm", 365 days (shared brief); the prompt's
`--seed 1` probe was not executed. **Runtime: not re-probed.** Source-verified evidence only.

## Stage index

| # | Stage | Document | Result |
|---|-------|----------|--------|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 | Command exposure | [stage-2-command-exposure.md](stage-2-command-exposure.md) | Functional |
| 3 | Report build | [stage-3-report-build.md](stage-3-report-build.md) | Functional |
| 4 | Evidence collection | [stage-4-evidence-collection.md](stage-4-evidence-collection.md) | Partially functional |
| 5 | Report write | [stage-5-report-write.md](stage-5-report-write.md) | Not functional (gating) |
| 6 | Gate call check | [stage-6-gate-call-check.md](stage-6-gate-call-check.md) | Partially functional |
| 7 | Dominance-seed probe | [stage-7-dominance-seed-probe.md](stage-7-dominance-seed-probe.md) | Functional (premise stale) |
| 8 | Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 1 High, 2 Medium, 3 Low.
