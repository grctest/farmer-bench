# Findings and fixes — rankability and minimum sample

**Verdict:** PARTIAL — 5 open findings (1 High, 2 Medium, 2 Low); 4 stale findings resolved.

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe. **[S]** = source-verified; **[R]** = runtime-probed in this audit (`/tmp/opencode/fb023/`); **[A]** = committed/generated artifact. No source was modified.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | V10 absent from self-check/collect automated evidence [R] |
| F2 | Medium | `collectSeasonEvidence` unreachable in production [S] |
| F3 | Medium | Harness-failure replacement has no production caller [S] |
| F4 | Low | Audit board shares ranked schema [S] |
| F5 | Low | Library `buildLeaderboard` only annotates small samples [R] |

---

## F1 — High: V10 absent from automated self-check/collect evidence paths

**File/symbol:** `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence:123-151 (no rankedAttemptCount); gates.ts#evaluateValidityGates:243-245 (conditional V10)`.

**Live-caller chain / probe:** `scripts/validity-gates.ts#runSelfCheck:280-285` / `#runCollection:563-575` → collector → `validityReleaseReport`; only `publish-gate.ts#evidenceFromInput:77-85` supplies v10.

**Evidence ([R] runtime-probed):** `evaluateValidityGates({})` emitted V1..V9 only; `collect.json` and `selfcheck.json` contain no `v10` key ([R]).

**Impact:** Automated/relase-gate artifacts cannot demonstrate that the minimum-sample rule was evaluated.

**Fix:** Populate `v10` in the collector (default 0) or emit `V10: missing()` when evidence is absent.

## F2 — Medium: Season evidence collector still unreachable in production

**File/symbol:** `src/farmbench/season/reports.ts#collectSeasonEvidence:268-289 (default now 4)`.

**Live-caller chain / probe:** Caller grep: `public/ops-season.ts:77` and tests only; `season/cli.ts:255` calls `writeSeasonReport` without collecting evidence.

**Evidence ([S] source-verified):** No runtime caller creates `SeasonValidityEvidence`; the collector is unreachable from the shipped season CLI ([S]).

**Impact:** The season artifact never records gate/archive status, so ranking enforcement cannot be audited from the report.

**Fix:** Call `collectSeasonEvidence` in `season/cli.ts` before `writeSeasonReport` and persist its verdict in `SeasonReport`.

## F3 — Medium: Failed-attempt replacement helper has no production caller

**File/symbol:** `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt:236; gates.ts#evaluateOutcomes:366-371`.

**Live-caller chain / probe:** Caller grep: barrel export + unit tests; V2 is not populated by `collectAutomatedValidityEvidence`.

**Evidence ([S] source-verified):** `collect.json` has no V2 evidence; a `harness_error` replacement is never stamped into a gate-consumed record ([S]/[R]).

**Impact:** The V2 same-seed replacement requirement is unexercised by shipped automation.

**Fix:** Wire the replacement into `season/orchestration.ts` and stamp evidence into V2.

## F4 — Low: All-attempts audit board shares the ranked schema

**File/symbol:** `src/farmbench/season/reports.ts#buildSeasonReport:171-173 → buildSeasonLeaderboard:117-128 → results.ts#buildLeaderboard:966-984 (allowExcluded:true)`.

**Live-caller chain / probe:** `writeLeaderboard` is called by `cli/commands/leaderboard.ts` on the ranked board only; the audit board lives inside `SeasonReport`.

**Evidence ([S] source-verified):** An audit board containing excluded attempts has the same `Leaderboard` shape as a ranked board ([S]).

**Impact:** A downstream consumer can publish an excluded-attempt board without any marker.

**Fix:** Add `kind:'audit'|'ranked'` to `Leaderboard` and require `kind==='ranked'` for publication writes.

## F5 — Low: Library-level buildLeaderboard still only annotates small samples

**File/symbol:** `src/farmbench/runner/results.ts#buildLeaderboard:1062-1064`.

**Live-caller chain / probe:** CLI `warnSmallBoard` (exit 2) and `publish-gate` V10 are the only blockers; direct library callers bypass them.

**Evidence ([R] runtime-probed):** Two-record board returned with `smallSample:true` and no exception ([R], `probe.json`).

**Impact:** Any new publication caller that skips the CLI/gate can persist a small board.

**Fix:** Add a `publication:true` option to `buildLeaderboard` that throws below `MIN_RANKED_ATTEMPTS`.

---

## Resolved since the earlier audit (now fixed — not open findings)

The following stale claims were re-verified and are **fixed in current source**. They are recorded here so a reader does not re-report them, and so the evidence for the fix is auditable:

- **Stale F1 — 'small board is warned about but still written, exit 0'** — `cli/commands/leaderboard.ts:66,74` now returns 2 and skips `writeLeaderboard` when `warnSmallBoard` fires ([S]). ([S] source-verified)
- **Stale F2 — 'V10 is never emitted / only published as annotation'** — `gates.ts#ValidityGateId` / `evaluateRankedSample` add V10 and `publish-gate.ts#evidenceFromInput` always supplies it (0 when no board) ([S]); conditional emission remains the F1 gap. ([S] source-verified)
- **Stale F3 — 'createRunResultRecord trusts caller-supplied exclusion flag'** — `results.ts:404` now derives `excluded = !isRankable({score}) ? true : excludedFromRanking`, so a caller cannot un-exclude a failed score ([S]). ([S] source-verified)
- **Stale F4 — 'season evidence defaults to 2 dominance seeds (< V7 minimum 4)'** — `season/reports.ts#collectSeasonEvidence:275` default is now 4 ([S]). ([S] source-verified)
