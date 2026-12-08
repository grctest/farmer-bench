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

## Enhancement pass

Re-derived every material claim from current source with read/grep only (no bash, no runtime).

Re-verified:
- Rule-change rerun gate: `scripts/release.ts:78-115` (policy conjunct `:82-83`, freshness `:92-114`), invoked `:269-272`, blocks `:283-289`; `errata.ts:114-118`.
- Retention policy: `retention.ts:74-97`; `assertReplacementChain` `:99-111` (no production caller).
- Adapter drift: `bundles.ts:86-127`; `disclosure.ts:190-193`; three-arg call `gates.ts:622-626`; leaderboard blind `reports.ts:126-147`.
- Harness replacement: `manager.ts:276-334`; barrel `ops-season.ts:47`; no CLI caller.

Corrected: stage 4's "Requires same seed? Yes" row - the helper accepts a `sameSeed` boolean and the only caller supplies `seasonId` equality (`retention.ts:106-110`).

New: NEW-01 - the same-seed policy cannot be enforced because `RetainedEvidenceRecord` carries no seed (`retention.ts:5-14`).

Could not re-verify: runtime season close or release rerun (no dispatcher probe authorized); runtime not re-probed.

Evidence classes: source-verified 5 (F16-1..4, NEW-01); committed-artifact 0; runtime-probed 0; historical 0.
