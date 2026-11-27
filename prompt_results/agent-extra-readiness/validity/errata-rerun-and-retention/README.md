# Errata rerun and retention farmer — audit index

Persona: AI agent playing a fixed-seed 365-day season, auditing one lens — a rule change forces a rerun and replacement-only retention bounds published evidence.

Docs read source-first: `lat.md/validity.md#Publication gates`, `lat.md/season-workflows.md#Reports`, `lat.md/validity-evidence.md#Baselines`, `#Errata and retention`, `#Archive and drift comparison`, plus the remaining non-test `lat.md/*.md` and root `README.md`.

- Verdict: **Partially functional.** The helpers are correct in isolation (drift flags `rulesHash`/`scoringHash` changes; replacement policy rejects a `provider_failure` attempt; `replaceHarnessFailedAttempt` enforces harness-only replacement). But none of the three policy helpers has a production caller in report or release paths, so stale evidence can survive a rule change and a bad replacement can be attempted through the library.
- Evidence classes: source-verified, runtime-probed (commands recorded below).

## Stage documents

| # | Stage | Doc | Result |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Docs state no-overwrite and rerun policies; agent sees no enforcement status. |
| 2 | Drift detection | [02-drift-detection.md](02-drift-detection.md) | `detectAdapterDrift` works but has no caller. |
| 3 | Rule-change rerun | [03-rule-change-rerun.md](03-rule-change-rerun.md) | `requiresRerunForRuleChange` is policy-only. |
| 4 | Retention probe | [04-retention-probe.md](04-retention-probe.md) | `assertReplacementOnlyForHarnessError` rejects non-harness failures — probe. |
| 5 | Harness replacement | [05-harness-replacement.md](05-harness-replacement.md) | `replaceHarnessFailedAttempt` enforces and preserves seed — library-only. |
| 6 | Report wiring | [06-report-wiring.md](06-report-wiring.md) | Leaderboard/report rank by `isRankable` only; no drift/rerun check. |
| 7 | Publication wiring | [07-publication-wiring.md](07-publication-wiring.md) | Release has no stale-evidence or replacement-policy step. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Violations are advisory; no blocking artifact. |

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — 7 severity-ranked findings.

## Probes actually run

1. Inline `bun -e`: `detectAdapterDrift(provA, {...provA,rulesHash:'r2'})` → `rulesChanged:true, requiresNewEntry:true`; same for `scoringHash`.
2. Inline `bun -e`: `assertReplacementOnlyForHarnessError` with `failureClass:'provider_failure'` → `Error: only a harness_error attempt can be replaced`.
3. Repo-wide greps recorded in stage docs for caller chains (no live callers for the three policy helpers).
