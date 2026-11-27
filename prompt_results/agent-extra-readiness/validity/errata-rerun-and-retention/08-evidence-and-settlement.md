# Stage 8 — Evidence and settlement

Intent: does a specific drift or replacement-policy violation surface as a blocked publication, or are these advisory?

## Evidence matrix

| Violation | Surface today | Class | Blocking? |
|---|---|---|---|
| `rulesHash`/`scoringHash` change | `detectAdapterDrift(...).requiresNewEntry` returned to caller only | runtime-probed + source-verified | No |
| Rule change forces rerun | `requiresRerunForRuleChange(...)` boolean, no caller | runtime-probed + source-verified | No |
| Non-harness replacement | `assertReplacementOnlyForHarnessError` throws when called; `replaceHarnessFailedAttempt` rejects at library API | runtime-probed + source-verified | Library-only; no tool/release path |
| Archive checksum | `checkSeasonAttemptArchives` rows → `collectSeasonEvidence.pass` | source-verified | Advisory unless fed to a gate |

## Settlement
`dist/release.json` (`scripts/release.ts:117-148`) records only per-step exit codes. `season/reports.ts#writeSeasonReport` writes a report whose schema (`:47-63`) has no drift/errata/retention section. No ledger/NAV mutation occurs for any policy violation; the only "settlement" is ranking inclusion, which is driven by stored `excludedFromRanking`/`failureClass` flags rather than the policy helpers.

## Verdict
All three policies are **advisory**. The agent cannot observe a policy violation through a tool or a blocked publish; it can only read helper return values by direct library calls.

## Fix
Emit a `policyViolations` array (with rule id, run id and reason) in both `dist/release.json` and the season report, and make any nonempty array fail the release step.

**Regression scenarios.** Positive: clean hashes and no replacements → empty array, publish allowed. Negative: one stale `scoringHash` manifest → `policyViolations` names it, publication blocked.
