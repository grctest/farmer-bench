# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree. Static anchor verification plus fixed-seed runtime probes (see [06-runtime-probe-log.md](06-runtime-probe-log.md)).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/validity/gates.ts#evaluateValidityGates` | yes | yes | yes | 3 |
| `src/farmbench/validity/gates.ts#validityReleaseReport` | yes | yes | yes | 11 |
| `src/farmbench/runner/rankability.ts#isSmallRankedSample` | yes | yes | yes | 10 |
| `src/farmbench/runner/rankability.ts#isRankable` | yes | yes | yes | 28 |
| `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` | yes | yes | yes | 8 |
| `src/farmbench/validity/evidence.ts#validityEvidenceComplete` | yes | yes | yes | 4 |

## Additional source symbols inspected

| Symbol | File | Verified role |
|---|---|---|
| `evaluateRankedSample` | `src/farmbench/validity/gates.ts:725` | V10 floor (`isSmallRankedSample`) + recompute equality |
| `isStrictReleaseProfile` | `src/farmbench/validity/gates.ts:383` | all 13 gate ids required for `publishable` |
| `readRankedAttemptCount` | `src/farmbench/validity/publish-gate.ts:392` | `Math.min` across board entries; `runCount` vs `runs` length |
| `evaluatePublicationGate` | `src/farmbench/validity/publish-gate.ts:86` | strict profile, verifiers, evidence completeness, provenance |
| `evidenceFromInput` | `src/farmbench/validity/publish-gate.ts:293` | `v10.rankedAttemptCount` default 0 |
| `createProductionVerifiers` | `src/farmbench/validity/production-verifiers.ts:111` | seed commitment vs seed-set hash wiring |
| `fairnessRecomputationFromAttempts` | `src/farmbench/validity/evidence.ts:199` | canonical seed-set hash |
| `exportLeaderboard` | `src/farmbench/runner/results.ts:1475` | `publication: true` refusal on small samples |
| `warnSmallBoard` / `runLeaderboard` | `src/farmbench/cli/commands/leaderboard.ts:18,48` | warning-only small-board path |
| `buildSeasonLeaderboard` | `src/farmbench/season/reports.ts:243` | publication flag passthrough |
| `buildLeaderboard` | `src/farmbench/runner/results.ts:1212` | publication throw + `smallSample` disclosure |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/validity.md#Publication gates` | yes |
| `lat.md/validity.md#Publication and validity` | yes |
| `lat.md/validity.md#Independent verifiers` | yes |
| `lat.md/scoring.md#Rankability and validity gates` | yes |
| `lat.md/validity-evidence.md#Automated evidence assembly` | yes |
| `lat.md/design-decisions.md#Gameability resistance` | yes |

## Evidence classes

- `doc-verified` — the four design docs plus `README.md` read directly.
- `source-verified` — every symbol above inspected at its current location.
- `runtime-probed` — probes A–F in `06-runtime-probe-log.md`; plus the existing test run of `tests/unit/validity/mandatory-gates-fail-closed.test.ts`.

## Summary

- Prompt-cited anchors checked: 6
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes executed: 6 (A–F)
- Files modified in `src/`, `tests/`, catalogs, config or `lat.md/`: none


---

## Post-fix verification (2026-12-31)

Commands run after implementing findings F1–F6:

| Command | Result |
|---|---|
| `bun test tests/unit/validity/mandatory-gates-fail-closed.test.ts` | 3 pass, 1 fail — remaining failure is the pre-existing V5 reference-artifact parity issue (out of scope) |
| `bun test tests/unit/validity/release-verifiers.test.ts` | 11 pass |
| `bun test tests/unit/validity/validity-gates.test.ts -t "requireAllGates"` | 1 pass |
| `bun test tests/unit/runner/results.test.ts` | 13 pass |
| `bun test tests/unit/zz-todo-v3-contracts.test.ts -t "season report leaderboard equals the CLI leaderboard"` | 1 pass |
| `bun test tests/unit/season/orchestration-report.test.ts` | 5 pass |
| `bunx biome check <12 touched files>` | 0 errors, 1 pre-existing warning (`rerunFailed` optional chain in publish-gate.ts) |
| `lat check` | 265 pre-existing repo-wide errors; edited `lat.md/validity.md` sections add no new errors |

Source files modified: `src/farmbench/validity/gates.ts`, `src/farmbench/validity/evidence.ts`, `src/farmbench/validity/production-verifiers.ts`, `src/farmbench/validity/publish-gate.ts`, `src/farmbench/cli/commands/leaderboard.ts`, `src/farmbench/cli.ts`, `src/farmbench/runner/results.ts`, `lat.md/validity.md`.
Test files modified: `tests/unit/validity/mandatory-gates-fail-closed.test.ts`, `tests/unit/validity/release-verifiers.test.ts`, `tests/unit/validity/validity-gates.test.ts`, `tests/unit/runner/results.test.ts`, `tests/unit/zz-todo-v3-contracts.test.ts`.

The earlier "Summary" section above is the original audit record (2026-12-29); it is preserved for history.
