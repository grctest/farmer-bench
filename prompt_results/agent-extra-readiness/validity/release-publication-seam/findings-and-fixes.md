# Findings and fixes — release/publication seam

Severity order: Critical → High → Medium → Low. **[S]** source-verified; **[R]** runtime-probed (`/tmp/opencode/fb023/`). No report was hand-authored to pass and no source edited.

---

## F1 — Critical: report writing never calls the validity release report [S]

**File/symbol:** `src/farmbench/season/reports.ts#writeSeasonReport:292-299` — only `assertPublicArtifactDisclosesNoSeed` + `writeFileAtomic`. `SeasonReport:48-63` has no validity field. Caller grep for `validityReleaseReport` found `evidence.ts:85,94`, `publish-gate.ts:47`, `scripts/validity-gates.ts:117,213,373` and tests — **none** in `season/reports.ts` or `season/cli.ts`.

**Live-caller chain:** `src/farmbench/season/cli.ts:255` → `writeSeasonReport` → atomic write, ungated.

**Impact:** a season report can be published with all V1–V9 gates failing; the suspected seam is real.

**Fix:** accept a `ValidityReleaseReport` in `writeSeasonReport`, refuse when `publishable === false`, and persist gate ids/evidence in the report.

---

## F2 — Critical: default dominance seeds = 2 cannot satisfy V7 [S/R]

**File/symbol:** `src/farmbench/season/reports.ts#collectSeasonEvidence:275-289` (`dominanceSeeds = 2`); `src/farmbench/validity/gates.ts#evaluateDominance:459-469` (`seeds >= 4`); `src/farmbench/validity/exploits.ts#collectDominanceEvidence:830` (own default 4). `collectSeasonEvidence` is test-only — no production caller.

**Probe [R]:** `collectDominanceEvidence(2)` → `seeds:2`; V7 would fail.

**Fix:** change default to 4, wire the collector into the report path, and surface the seed count in the report.

---

## F3 — High: the only gate-aware release step always fails [R]

**File/symbol:** `scripts/release.ts#RELEASE_COMMANDS:37-48` → `scripts/validity-gates.ts#runSelfCheck:209-242` → `collectAutomatedValidityEvidence()` with no base (V1–V5/V8 missing) + stale `COMMITTED_BASELINE_GATE_INPUT`. `runReleaseWorkflow:79-87` stops at the first nonzero exit.

**Probe [R]:** `bun run validity:gates -- --self-check --baseline committed` → exit 1, `release.publishable:false`, `missing V1,V2,V3,V4,V5,V8`, `baselineGate.pass:false`.

**Fix:** switch release to a fully evidenced `--collect` invocation and regenerate the committed baseline.

---

## F4 — Medium: `dist/release.json` records no gate detail [S]

**File/symbol:** `scripts/release.ts#writeReleaseJson:117-148` writes `checks: [{name, exitCode}]` only; no gate ids, evidence strings, dominance seeds or baseline status.

**Fix:** include `validity` and `baselineGate` sections from the gate result in the release artifact.

---

## F5 — Medium: report build does not verify settlement itself [S]

**File/symbol:** `src/farmbench/season/reports.ts#buildSeasonReport:133-208` does not call `checkSeasonAttemptArchives:223-252`; `src/farmbench/validity/evidence.ts#collectArchiveEvidence:187` defaults `reportMatchesSavedScore` to false.

**Fix:** verify archives inside report build and fail closed on a missing saved-score match.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `writeSeasonReport` ungated; no V1–V9 in report [S] |
| F2 | Critical | Season evidence defaults to 2 dominance seeds < V7 minimum 4 [S/R] |
| F3 | High | Release validity step always exits 1 [R] |
| F4 | Medium | Release artifact stores only exit codes, no gate evidence [S] |
| F5 | Medium | Report build does not verify settlement [S] |
