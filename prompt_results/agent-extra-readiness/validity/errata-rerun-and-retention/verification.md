# Verification

## What verified

- `requiresRerunForRuleChange` returns true for any changed rule
  (`errata.ts:114-118`) and is called by `evaluateRuleChangeRerun`
  (`release.ts:82-83`), which blocks release (`release.ts:286-289`).
- `assertReplacementOnlyForHarnessError` enforces harness-only, same-seed,
  linked, retained-evidence replacement (`retention.ts:74-97`).
- `detectAdapterDrift` compares six dimensions and sets `requiresNewEntry`
  (`bundles.ts:86-116`).
- `replaceHarnessFailedAttempt` rejects non-`harness_error` attempts and keeps
  the original seed (`manager.ts:276-334`), and is exported
  (`ops-season.ts:47`).
- `buildSeasonLeaderboard` does not consult drift/rerun/replacement
  (`reports.ts:126-147`).

## What did not verify (not re-probed)

- Runtime behavior of a season close or release rerun (no bash, no provider,
  no dispatcher probe authorized).
- Whether any external operator tooling calls the public season export.

## rg queries used

- `requiresRerunForRuleChange|assertReplacementOnlyForHarnessError|detectAdapterDrift|replaceHarnessFailedAttempt|calibrationAcceptanceGate|comparePerformanceProfile|checkBudget`

## Evidence summary

| Symbol | Production caller | Enforced? |
| --- | --- | --- |
| `requiresRerunForRuleChange` | `evaluateRuleChangeRerun` | Yes |
| `assertReplacementOnlyForHarnessError` | none (tests) | No |
| `detectAdapterDrift` | optional disclosure adapter (never passed) | No |
| `replaceHarnessFailedAttempt` | public barrel only | Exposed, not wired |

## Fixed setup

seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not
re-probed.
