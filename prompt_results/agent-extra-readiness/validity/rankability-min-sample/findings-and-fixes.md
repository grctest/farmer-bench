# Findings and fixes — rankability and minimum sample

Severity order: Critical → High → Medium → Low. **[S]** source-verified with live-caller chain; **[R]** runtime-probed (see `/tmp/opencode/fb023/probe.out`). No source edited.

---

## F1 — High: small-sample board is warned about but published [S]

**File/symbol:** `src/farmbench/cli/commands/leaderboard.ts#warnSmallBoard:18-42` reports an error string when `Math.min(...counts) < MIN_RANKED_ATTEMPTS`, but `#runLeaderboard:64-67` then calls `writeLeaderboard`, prints JSON and returns `0`; the fallback at `:71-74` does the same. `src/farmbench/runner/results.ts#buildLeaderboard:1061-1063` only annotates `smallSample`.

**Live-caller chain:** `src/farmbench/cli.ts` → `runLeaderboard` → `readSeasonManifest`/`exportLeaderboard` → `buildSeasonLeaderboard`/`buildLeaderboard` → `writeLeaderboard`.

**Probe [R]:** `buildLeaderboard([2 records])` → `smallSample:true`, `minimumRankedSamples:5`, entry still returned; no exception.

**Impact:** a 2-run season yields a persisted, schema-valid leaderboard that looks like any other; only a stderr warning distinguishes it.

**Fix:** make `runLeaderboard` return nonzero (and skip `writeLeaderboard`) when `warnSmallBoard` fires, or delegate to `evaluatePublicationGate(..., ['--board', path])` and propagate its exit 2.

---

## F2 — High: V10 is never emitted by the automated gate paths [S/R]

**File/symbol:** `src/farmbench/validity/gates.ts#evaluateValidityGates:240-243` emits V10 only when `evidence.v10 !== undefined`; `src/farmbench/validity/evidence.ts#buildValidityEvidence:49-78` and `#collectAutomatedValidityEvidence:114-142` have no v10 field. `src/farmbench/validity/publish-gate.ts#evidenceFromInput:67-76` is the sole v10 producer.

**Live-caller chain:** `scripts/validity-gates.ts#runSelfCheck:209-213` / `#runCollection:364-374` → `collectAutomatedValidityEvidence` → `validityReleaseReport` → no V10. Only `src/farmbench/cli.ts:214-225` (`validity publish --board`) reaches `evaluatePublicationGate` → v10.

**Probe [R]:** `evaluateValidityGates({})` → ids `V1..V9` only; `--self-check` and `--collect` JSON contain no `v10`; a supplied `rankedAttemptCount:2` makes `V10.pass:false`.

**Fix:** emit `V10: missing()` when evidence is absent, or populate `v10` in `collectAutomatedValidityEvidence` from the leaderboard count.

---

## F3 — Medium: failed-attempt replacement helper has no production caller [S]

**File/symbol:** `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt:236`, exported only via `src/farmbench/public/ops-season.ts:47`. `src/farmbench/validity/gates.ts#evaluateOutcomes:354-360` requires replacement evidence, but nothing in the shipped flow creates it.

**Caller chain found:** `tests/unit/season/manager.test.ts:102-138` and the barrel export — no `src/` runtime caller.

**Fix:** call it from `src/farmbench/season/orchestration.ts` when a `harness_error` manifest is produced, and stamp `replacementOfRunId` / `replacementSeedSame` into the outcome evidence consumed by V2.

---

## F4 — Medium: season evidence collector is unreachable [S]

**File/symbol:** `src/farmbench/season/reports.ts#collectSeasonEvidence:268-289` (default `dominanceSeeds = 2`) is referenced only by `tests/unit/season/orchestration-report.test.ts:155`. `SeasonReport` (`reports.ts:48-63`) has no validity section; `writeSeasonReport:292-299` writes regardless of gate status.

**Fix:** wire `collectSeasonEvidence` into `src/farmbench/season/cli.ts` before `writeSeasonReport`, and record a validity report in the season artifact.

---

## F5 — Low: `allAttemptsLeaderboard` bypasses the rankability guard by design [S]

**File/symbol:** `src/farmbench/season/reports.ts#buildSeasonReport:171-173` passes `includeExcluded:true` → `src/farmbench/season/reports.ts#buildSeasonLeaderboard:127` → `results.ts#buildLeaderboard` with `allowExcluded:true` (`:976-983`). The board uses the same `Leaderboard` schema as the ranked one.

**Fix:** add a distinct `kind` marker and require an explicit audit flag in `writeLeaderboard`.

---

## F6 — Low: card creation trusts caller-supplied exclusion flag [S]

**File/symbol:** `src/farmbench/runner/results.ts#createRunResultRecord:394-424` accepts `excludedFromRanking?: boolean` from the caller (`:400`) without deriving it from `isRankable`; the consistency check at `:465-481` only catches a failure class on an unexcluded card.

**Fix:** compute exclusion from `isRankable({outcome: score.outcome, ...})` inside the creator.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Small board warned but written and exit 0 [S] |
| F2 | High | V10 absent from self-check/collect automated paths [S/R] |
| F3 | Medium | `replaceHarnessFailedAttempt` unreachable in production [S] |
| F4 | Medium | `collectSeasonEvidence` unreachable; report carries no gate status [S] |
| F5 | Low | Audit board shares ranked schema and bypasses guard [S] |
| F6 | Low | `createRunResultRecord` trusts caller exclusion flag [S] |
