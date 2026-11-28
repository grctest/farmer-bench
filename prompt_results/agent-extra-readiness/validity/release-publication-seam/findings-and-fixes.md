# Findings and fixes — release/publication seam

**Verdict:** FAIL — 4 open findings (1 Critical, 1 High, 2 Medium); 2 stale findings resolved.

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe. **[S]** = source-verified; **[R]** = runtime-probed in this audit (`/tmp/opencode/fb023/`); **[A]** = committed/generated artifact. No source was modified.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `writeSeasonReport` ungated; no V1-V9 in report [S] |
| F2 | High | Only gate-aware release step always exits 1 [R] |
| F3 | Medium | `dist/release.json` stores only exit codes [S] |
| F4 | Medium | Report build does not verify settlement [S] |

---

## F1 — Critical: writeSeasonReport never calls the validity release report

**File/symbol:** `src/farmbench/season/reports.ts#writeSeasonReport:292-299; SeasonReport:48-63 has no validity field`.

**Live-caller chain / probe:** Caller grep: `season/cli.ts:255` → `writeSeasonReport`; `validityReleaseReport` callers are evidence.ts/publish-gate.ts/validity-gates.ts/tests only.

**Evidence ([S] source-verified):** Source-verified: no validity import in `season/reports.ts` or `season/cli.ts`; a report can be written with all gates failing ([S]).

**Impact:** A season report can be published regardless of V1-V9 status — the suspected seam is real.

**Fix:** Accept a `ValidityReleaseReport`, refuse when `publishable:false`, and persist gate ids/evidence in `SeasonReport`.

## F2 — High: Only gate-aware release step always exits 1

**File/symbol:** `scripts/release.ts#RELEASE_COMMANDS:101-112 → scripts/validity-gates.ts#runSelfCheck:309-327`.

**Live-caller chain / probe:** `runReleaseWorkflow:176-185` stops at first nonzero; step uses `--self-check --baseline committed`.

**Evidence ([R] runtime-probed):** `bun run validity:gates -- --self-check --baseline committed` → exit 1, `baselineGate.pass:false` (`cash_out:1 heuristic 15075711c <= baseline 17243161c`) ([R]).

**Impact:** No publication seam demonstrably completes through the release workflow.

**Fix:** Reconcile committed sentinel and switch to a fully evidenced `--collect` release step.

## F3 — Medium: dist/release.json records only step exit codes

**File/symbol:** `scripts/release.ts#writeReleaseJson:216-249 (`checks: [{name, exitCode}]`)`.

**Live-caller chain / probe:** `runReleaseWorkflow:196` always writes the artifact; no gate result is passed in.

**Evidence ([S] source-verified):** Artifact payload has no gate ids, evidence strings, dominance seeds or baseline status ([S]).

**Impact:** An operator cannot see why publication was blocked from the release artifact.

**Fix:** Include `validity` and `baselineGate` sections derived from the collect output.

## F4 — Medium: Report build does not verify settlement itself

**File/symbol:** `src/farmbench/season/reports.ts#buildSeasonReport:133-208 vs #checkSeasonAttemptArchives:223-252`.

**Live-caller chain / probe:** `checkSeasonAttemptArchives` reachable only via `collectSeasonEvidence`/tests; `evidence.ts:196` defaults `reportMatchesSavedScore:false`.

**Evidence ([S] source-verified):** Source-verified absence of the call inside report build ([S]).

**Impact:** A report can be assembled from attempts whose saved-score match was never checked.

**Fix:** Call the archive check inside report build and fail closed on missing saved-score evidence.

---

## Resolved since the earlier audit (now fixed — not open findings)

The following stale claims were re-verified and are **fixed in current source**. They are recorded here so a reader does not re-report them, and so the evidence for the fix is auditable:

- **Stale F1 — 'report writing never calls the validity release report'** — Still open as F1 — re-verified, not resolved. ([S] source-verified)
- **Stale F2 — 'default dominance seeds = 2 cannot satisfy V7'** — `collectSeasonEvidence:275` now defaults to 4; `collectDominanceEvidence` also defaults 4 and V7 requires >=4 ([S]). Reachability gap remains F4 in prompt 7. ([S] source-verified)
- **Stale F3 — 'release workflow never runs coverage assertions'** — `runReleaseWorkflow:133-134` now calls `assertMetamorphicCoverage()` and `assertExploitBotCoverage()` before any step ([S]). ([S] source-verified)
- **Stale F4 — 'dist/release.json records no gate detail'** — Still open as F3 — re-verified. ([S] source-verified)
- **Stale F5 — 'report build does not verify settlement'** — Still open as F4 — re-verified. ([S] source-verified)
