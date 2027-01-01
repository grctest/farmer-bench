# Findings and fixes

Re-derived on 2026-12-29 for `prompts/testing_prompts/48-one-run-leaderboard-farmer.md`.
Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`.
No source, test, catalog, config or `lat.md` file was changed.

The fail-closed core behaves as documented: the V10 floor is 5, the smallest board `runCount` wins, all-null fairness knobs fail V1, and missing verifiers fail closed with the failing gate named. The findings below are the gaps between that intent and current behaviour.

## F1

**HIGH — Production V1 requires `committedSeedSetHash` to equal two incompatible hashes, so V1 can never pass with `--season-seed` and `--attempts`.**

**Observed.** `createProductionVerifiers({ seasonSeed: 'season-seed-1', attempts: [...] })` returns
`recomputeCommittedSeedSetHash = commitSeasonSeed('season-seed-1') = 322f50b5…`, while
`fairnessRecomputationFromAttempts` yields a model `seedSetHash = 23828954…`. `evaluateFairness` requires
`evidence.committedSeedSetHash` to equal both (`gates.ts:829` and `gates.ts:847`), so V1 fails whichever value is submitted:
`fairness=mismatch` or `commitmentVerified=false`. The existing test
`tests/unit/validity/mandatory-gates-fail-closed.test.ts:84-87` fails today (`Expected: true / Received: false`), and line 181-185 lists `V1` among the unexpected failures.

**Root cause.**
- `src/farmbench/validity/production-verifiers.ts:167` — `recomputeCommittedSeedSetHash: () => seasonSeedCommitment`, where `seasonSeedCommitment = commitSeasonSeed(seed, salt)` (`src/farmbench/engine/season-seed.ts:18-24`, `sha256(salt\0seed)`).
- `src/farmbench/validity/evidence.ts:207-211` — `fairnessRecomputationFromAttempts` computes `seedSetHash = canonicalHash({ domain: 'farmbench-fairness-seed-set-v1', seeds })`.
- `src/farmbench/validity/gates.ts:813-951` — `evaluateFairness` treats both fields as the same hash (and `productionVerifiersSatisfied` at `production-verifiers.ts:260` calls `verifyCommitment(evidence.v1.committedSeedSetHash)`).

**Fix.** Separate the two concepts instead of overloading `committedSeedSetHash`:
- In `createProductionVerifiers`, set `recomputeCommittedSeedSetHash` to the canonical seed-set hash recomputed from the manifest attempts (reuse the `fairnessEvidence` builder in `fairnessRecomputationFromAttempts`), and keep `verifyCommitment` for the seed commitment only.
- Add an explicit `committedSeedCommitment?: string` to `ValidityEvidence['v1']` (`src/farmbench/validity/gates.ts:277-284`), verify it with `verifyCommitment` in `productionVerifiersSatisfied` (`src/farmbench/validity/production-verifiers.ts:258-270`), and stop comparing it to `committedSeedSetHash` there.
- Alternatively, if the intent is one hash, make `FairnessModelEvidence.seedSetHash` and `fairnessRecomputationFromAttempts` use `commitSeasonSeed` over a canonical seed-set string. The first option matches the documented meaning ("canonical hash of this model's sorted effective seed set", `gates.ts:91`).

**Regression test.** `tests/unit/validity/mandatory-gates-fail-closed.test.ts:83-88` (already failing) and `:170-186`; add a case asserting V1 passes when evidence supplies the seed-set hash and a separate seed commitment passes `verifyCommitment`.

## F2

**HIGH — `farmbench leaderboard` writes a ranked one-run board and exits 0.**

**Observed.** On the sealed-manifest path, a one-attempt season produces `leaderboard.json` containing `rank: 1`, `runCount: 1`, `smallSample: true`, `minimumRankedSamples: 5`, with stderr
`rankability: board has an entry with 1 ranked attempts; 5 are required to publish (V10)` and exit code `0`.
This is the publication surface named in the prompt; the rank exists on disk.

**Root cause.**
- `src/farmbench/cli/commands/leaderboard.ts:18-44` — `warnSmallBoard` returns `true` when the minimum is not met, but the return values at `:66` and `:74` are discarded.
- `src/farmbench/cli/commands/leaderboard.ts:65-69` — `buildSeasonLeaderboard(manifest.attempts)` is called without `{ publication: true }`, and `writeLeaderboard(...)` always runs before `return 0`.
- Contrast `exportLeaderboard` (`src/farmbench/runner/results.ts:1475-1495`), which passes `publication: true` and throws `RangeError: Cannot publish a leaderboard with fewer than 5 ranked attempts per model`.

**Fix.** In `runLeaderboard`:
- Pass `{ publication: true }` to `buildSeasonLeaderboard` on the sealed-manifest path (`leaderboard.ts:65-67`) and `buildLeaderboard` on the fallback path (`:73`, already enforced in `exportLeaderboard`).
- Catch the `RangeError` (or the `warnSmallBoard` boolean) and return `1` without calling `writeLeaderboard`; emit the warning text as the error. If an audit export must remain possible, gate it behind an explicit `--allow-small-sample` flag mirroring `season/cli.ts:296` and never write a board with `rank` without the flag.

**Regression test.** `tests/unit/zz-todo-v3-contracts.test.ts:835-841` currently asserts the warning-plus-exit-0 behaviour; update it to assert `code === 1` and that `leaderboard.json` is not written (or that it requires the explicit override). Add a case in `tests/unit/runner/results.ts` for `buildSeasonLeaderboard(..., { publication: true })`.

## F3

**MEDIUM — `evaluatePublicationGate` discards the board count when constructing V10 evidence.**

**Observed.** A five-run board (`--board` with `runCount: 5`) without a matching `rankedAttemptCount` in the evidence JSON yields
`rankedAttemptCount: 5` on the decision but V10 `evidence: "rankedAttempts=0; minimum=5; smallRankedSample=true; recomputed=mismatch"`.
The published gate evidence therefore does not reflect the recomputed board count.

**Root cause.** `src/farmbench/validity/publish-gate.ts:293-302` — `evidenceFromInput` always writes
`v10: { rankedAttemptCount: input.rankedAttemptCount ?? 0 }`; `rankedCountFromBoard` is only attached to the result (`:251`) and supplied as the verifier (`:125-127`).

**Fix.** Use the board-derived count as the submitted value when the evidence omits it: have `evaluatePublicationGate` compute `rankedAttemptCount` first and pass it into `evidenceFromInput` (`rankedAttemptCount: input.rankedAttemptCount ?? rankedAttemptCount ?? 0`), while still rejecting an explicit, disagreeing submitted count. Update the V10 evidence string to show the source of the count.

**Regression test.** In `tests/unit/validity/release-verifiers.test.ts`, assert that `--board` with `runCount: 5` and evidence without `v10` produces `rankedAttempts=5; … recomputed=match`.

## F4

**MEDIUM — V10's board recompute is circular on the `--board`-only path and accepts malformed or count-only entries.**

**Observed.** With evidence `{v10:{rankedAttemptCount:10}}`:
- `[{runCount:10, runs:10}, null]` → `rankedAttemptCount: 10`, V10 `pass: true`
- `[{runCount:10, runs:10}, "one-run"]` → `rankedAttemptCount: 10`, V10 `pass: true`
- `[{runCount:10}]` (no `runs`) → `rankedAttemptCount: 10`, V10 `pass: true`
- ten rows with duplicate `runId` → `rankedAttemptCount: 10`, V10 `pass: true`

**Root cause.**
- `src/farmbench/validity/publish-gate.ts:403` — `if (!isRecord(entry)) continue;` silently skips non-object rows despite the comment at `:386-388` ("Every entry must declare a positive integer `runCount`").
- `src/farmbench/validity/publish-gate.ts:415-428` — the `runs.length !== count` cross-check only runs when `Array.isArray(runs)`; a count-only entry is trusted. Duplicate `runId`s are never checked.
- `src/farmbench/validity/publish-gate.ts:101-127` — the board itself is the "independent" recompute, so a fabricated board can satisfy both the submitted evidence and the verifier without any `--attempts` manifest.

**Fix.**
- Replace `continue` with `throw new TypeError('board entry must be an object with positive integer runCount')`.
- Require a `runs` array (or an explicit `verifiedBy: 'attempts-manifest'` marker) and reject duplicate `runId`s within a board.
- Treat `--attempts` as the only independent V10 source: when `--attempts` is not supplied, either fail V10 closed (`verifyRankedAttemptCount` returns `null`) or mark the board recompute as unverified in the gate evidence.
- Add a unit test in `tests/unit/validity/release-verifiers.test.ts` for non-object/duplicate rows and for a count-only board without `--attempts`.

## F5

**MEDIUM — `validityEvidenceComplete(..., { requireAllGates: false })` is unreachable dead code, contradicting `lat.md/validity-evidence.md`.**

**Observed.** `validityEvidenceComplete` returns `false` on `!report.publishable` before reaching the `requireAllGates` branch (`src/farmbench/validity/evidence.ts:430-438`). Because `validityReleaseReport` only sets `publishable` when `isStrictReleaseProfile(passedIds)` requires all 13 gates (`gates.ts:702-717`), the fallback `report.results.length >= 9` can never be reached. `lat.md/validity-evidence.md#Automated evidence assembly` documents that `requireAllGates: false` "restores the legacy nine-result check".

**Fix.** Either:
- remove `requireAllGates` from `validityEvidenceComplete` and update the `lat.md` sentence, or
- when `requireAllGates === false`, evaluate gates without the strict profile (`const results = evaluateValidityGates(evidence, verifiers)`; require `results.every(pass && results.length >= 9)`), so the documented legacy mode actually exists.

**Regression test.** Add a case to `tests/unit/validity/validity-gates.test.ts` asserting the documented `requireAllGates: false` behaviour (or asserting the option is gone).

## F6

**LOW — `warnSmallBoard` counts raw runs, not distinct seeds.**

**Observed.** `src/farmbench/cli/commands/leaderboard.ts:25-34` takes `record.runCount ?? record.usage?.runCount`, while publication rankability counts distinct `baseSeed ?? runId` (`src/farmbench/runner/results.ts:1265-1277`). A five-row board made of same-seed replacements has `runCount: 5` and would not warn, although the ranked sample count is 1.

**Fix.** Derive the count from `entry.runs` distinct `baseSeed`/`runId` (mirroring `rankedSampleCount` in `results.ts`) or publish `rankedSampleCount` on the entry and use it.

## Notes

- No agent-facing tool can publish a leaderboard (533 provider-visible tools; none for leaderboard/publication), so this surface is CLI/library-only.
- The V5 entry in `tests/unit/validity/mandatory-gates-fail-closed.test.ts:185` is a separate reference-artifact parity issue and out of scope for this prompt.
- `evaluatePublicationGate` names `V11` in `failingGateIds` even when no nightly evidence was submitted, because `createProductionVerifiers` supplies a `verifyNightly` hook that returns `null` and the gate synthesises a `blocked: true` report. This is fail-closed and not counted as a finding, but the evidence string reads as a measured `blocked=true` rather than "evidence missing".


---

## Implementation status

Implemented on 2026-12-31. Every finding below is now enforced and covered by a
regression test. The original audit evidence above is preserved unchanged.

### F1 — HIGH — Production V1 hash regimes

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/validity/gates.ts` — added optional `committedSeedCommitment` to `ValidityEvidence['v1']`.
  - `src/farmbench/validity/evidence.ts` — threaded `committedSeedCommitment` through `ValidityEvidenceInput`, `buildValidityEvidence`, `normalizeEvidenceInput` and `FairnessBundleOptions`.
  - `src/farmbench/validity/production-verifiers.ts` — `recomputeCommittedSeedSetHash` now returns the canonical seed-set hash recomputed from the attempt manifest (`fairnessRecomputationFromAttempts`); `productionVerifiersSatisfied` verifies the operator seed commitment from `committedSeedCommitment` via `verifyCommitment` instead of comparing it to `committedSeedSetHash`.
  - `tests/unit/validity/mandatory-gates-fail-closed.test.ts` — fixture uses the canonical seed-set hash with a separate commitment; added `V1 separates the seed-set hash from the season-seed commitment`.
- **Test / probe evidence:** `bun test tests/unit/validity/mandatory-gates-fail-closed.test.ts` — the V1 tests pass (3 of 4 tests pass; the remaining failure is the pre-existing V5 reference-artifact parity issue the audit declared out of scope).
- **Intentional behavior change:** `committedSeedSetHash` is strictly the canonical hash of the model's sorted effective seed set; the operator seed commitment is a distinct optional field. A submission still carrying only the old seed commitment no longer satisfies V1.

### F2 — HIGH — `farmbench leaderboard` writes a ranked one-run board

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/cli/commands/leaderboard.ts` — `runLeaderboard` now builds the sealed-manifest board with `{ publication: true }` and the fallback path through `exportLeaderboard(..., { publication: true })`; a below-floor board throws before `writeLeaderboard`. Added `LeaderboardCommandOptions.allowSmallSample` (audit override) and `warnSmallBoard` only runs when that override is active.
  - `src/farmbench/cli.ts` — `leaderboard <season-id> [--allow-small-sample]` flag and help text.
  - `src/farmbench/runner/results.ts` — `exportLeaderboard` accepts `{ publication?: boolean }`.
  - `tests/unit/zz-todo-v3-contracts.test.ts` — contract test now asserts exit `1`, the publication error and that `leaderboard.json` is not written; the explicit `--allow-small-sample` override writes the annotated small board.
- **Test / probe evidence:** `bun test tests/unit/zz-todo-v3-contracts.test.ts -t "season report leaderboard equals the CLI leaderboard"` — pass.
- **Intentional behavior change:** a one-run season now exits non-zero and writes no `leaderboard.json`; an audit export requires the explicit override flag.

### F3 — MEDIUM — `evaluatePublicationGate` discards the board count

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/validity/publish-gate.ts` — `evidenceFromInput(value, boardCount)` now uses the validated board count as `v10.rankedAttemptCount` when the evidence omits it; an explicit submitted count is still used and still compared against the independent verifier.
  - `tests/unit/validity/release-verifiers.test.ts` — `V10 board evidence reflects the board count when the submission omits it`.
- **Test / probe evidence:** `bun test tests/unit/validity/release-verifiers.test.ts` — 11 pass.

### F4 — MEDIUM — V10 board recompute circular / malformed rows accepted

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/validity/publish-gate.ts` — `readRankedAttemptCount` now rejects non-object entries, requires a `runs` array whose length matches `runCount`, requires each row to be an object with a non-empty string `runId`, and rejects duplicate run ids. `verifyRankedAttemptCount` now returns only the sealed `--attempts` manifest count (null without `--attempts`), so a board cannot satisfy V10 by itself.
  - `tests/unit/validity/release-verifiers.test.ts` — added `a board without --attempts cannot satisfy V10 on its own` and `malformed, count-only and duplicate board rows are rejected`; updated existing board fixtures to carry `runs` arrays and to pass `--attempts` for the V10-pass case.
- **Test / probe evidence:** `bun test tests/unit/validity/release-verifiers.test.ts` — 11 pass.
- **Intentional behavior change:** `--attempts` is now the only independent V10 source. A board alone fails V10 closed (`recomputed=unavailable`). Every board entry must carry a `runs` array whose length matches `runCount` and whose run ids are unique.

### F5 — MEDIUM — `validityEvidenceComplete` `requireAllGates:false` dead code

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/validity/evidence.ts` — with `requireAllGates: false`, `validityEvidenceComplete` evaluates gates directly and returns true when at least nine gates pass, independent of the strict thirteen-gate profile.
  - `tests/unit/validity/validity-gates.test.ts` — `requireAllGates:false restores the documented nine-result check`.
- **Test / probe evidence:** `bun test tests/unit/validity/validity-gates.test.ts -t "requireAllGates"` — 1 pass.

### F6 — LOW — `warnSmallBoard` counts raw runs, not distinct seeds

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/runner/results.ts` — `LeaderboardEntrySchema` and `buildLeaderboard` publish `rankedSampleCount` (distinct `baseSeed ?? runId`).
  - `src/farmbench/cli/commands/leaderboard.ts` — `warnSmallBoard` prefers `rankedSampleCount` over raw `runCount`.
  - `tests/unit/runner/results.test.ts` — asserts `runCount: 5` with `rankedSampleCount: 1` for same-seed rows.
  - `tests/unit/zz-todo-v3-contracts.test.ts` — asserts the emitted board carries `rankedSampleCount`.
- **Test / probe evidence:** `bun test tests/unit/runner/results.test.ts` — 13 pass; zz-todo contract test pass.

### Incidental correctness fix in the same scope

`StewardshipReportSchema` in `src/farmbench/runner/results.ts` was missing the
newer `StewardshipReport` fields (`debtCents`, `deferredUpkeepPoints`,
`deferredUpkeepDebtCents`, `activeLeases`, `certifications`,
`storedInventoryValueCents`, `perennialBlockCount`), so `validateRunResultRecord`
rejected every season manifest and the leaderboard path could not build a board.
The optional fields were added to the schema. Verified with
`bun test tests/unit/season/orchestration-report.test.ts` (5 pass).

### Documentation

- `lat.md/validity.md` — V10 now cites `--attempts` as the independent source and documents board validation + the F3 submitted-count behavior; V1 documents the seed-set hash vs operator seed commitment distinction.
- `lat check`: 265 pre-existing repo-wide errors; the edited `lat.md/validity.md` sections add no new errors.

### Generated-artifact note

Per the task guardrails, no golden/reference/API artifacts were regenerated.
The following generated artifacts may be stale relative to the touched public
surface and should be regenerated by the owning pipeline:

- `src/farmbench/api-manifest.json` — `ValidityEvidence['v1'].committedSeedCommitment`, `ValidityEvidenceInput.committedSeedCommitment`, `LeaderboardCommandOptions`, `exportLeaderboard` options and `runLeaderboard` options.
- Any golden two-run leaderboard snapshots that assert exact entry JSON now see the additive `rankedSampleCount` field.
