# Verification

Re-verified on 2027-01-01 against the current `src/` and `lat.md/` tree, with fixed-seed (`--seed 1`) runtime probes. Evidence classes: `source-verified` and `runtime-probed`.

## Exact commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/scoring-policy-identity.test.ts` | 4 pass, 0 fail, 27 expect() calls |
| `bun test tests/unit/runner/results.test.ts tests/unit/validity/scoring-validity.test.ts` | 31 pass, 0 fail, 163 expect() calls |
| `bun test --timeout 60000 tests/unit/persistence/run-manager.test.ts` | 4 pass, 0 fail, 22 expect() calls |
| `bun test tests/unit/cli/args.test.ts -t "parses known flags and defaults"` | 1 pass, 6 filtered |
| `bun x biome check tests/unit/scoring-policy-identity.test.ts tests/unit/cli/args.test.ts` | clean |
| `bun probes/probe-01-orientation.seed1.ts` | exit 0 — `hashMatchesReconstruction: true`, `navAuthority.matches: true`, scoring identity visible on all three tools |
| `bun probes/probe-03-seal-and-tamper.seed1.ts` | exit 0 — `rawScoreSealable: accepted`, valid verify passes, 7 tamper mutations rejected |
| `bun probes/probe-04-version-binding.seed1.ts` | exit 0 — live hash matches, next-version hash differs, V1 catches stale scoring hash |
| `bun probes/probe-05-seed-disclosure.seed1.ts` | exit 0 — leaks rejected, `emptySeedSet: threw`, `shortSeedValueCollision: accepted` |
| `bun probes/probe-06-production-attempt.seed1.ts` | exit 0 — `outcome: succeeded`, manifest `completed` |

`probe-02-scoring-run.seed1.out` retains its earlier 365-day recording (policy v4) and was not re-run to honor the no-365-day-sweep rule; stage-2 authority is re-proven by `probe-01`'s `navAuthority.matches: true` and `probe-03`/`probe-06` sealing. The 365-day CLI persistence test in `tests/unit/cli/args.test.ts` was also not executed for the same reason; its new assertions (sealed card with `provenance.scoringHash === SCORING_POLICY_HASH`) are source-verified.

No live model provider was invoked.

## Runtime probes (seed 1)

| Probe | What it exercises | Recorded output |
|---|---|---|
| `probes/probe-01-orientation.seed1.ts` | agent visibility of scoring identity + hash reconstruction + NAV authority | `probe-01-orientation.seed1.out` |
| `probes/probe-02-scoring-run.seed1.ts` | dispatcher 365-day run, both bases, policy-selected basis | `probe-02-scoring-run.seed1.out` (historical, not re-run) |
| `probes/probe-03-seal-and-tamper.seed1.ts` | createSealedRunResultRecord, verify, 7 tamper mutations | `probe-03-seal-and-tamper.seed1.out` |
| `probes/probe-04-version-binding.seed1.ts` | version-change hash/ fingerprint / portable seal / V1 | `probe-04-version-binding.seed1.out` |
| `probes/probe-05-seed-disclosure.seed1.ts` | assertPublicArtifactDisclosesNoSeed + V12 gate | `probe-05-seed-disclosure.seed1.out` |
| `probes/probe-06-production-attempt.seed1.ts` | real `executeAttempt` (MockProvider, managed dataDir) | `probe-06-production-attempt.seed1.out` |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/runner/results.ts#verifySealedRunResultRecord` | yes | yes | yes | 4 |
| `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed` | yes | yes | yes | 8 |
| `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` | yes | yes | yes | 10 |
| `src/farmbench/engine/scoring.ts#SCORING_POLICY_VERSION` | yes | yes | yes | 5 |
| `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` | yes | yes | yes | 6 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/runner/results.ts#resultProvenanceFingerprint` | yes | yes | yes | 3 |

## Live-caller chains

- `SCORING_POLICY_HASH` → `season/attempt.ts#buildAttemptProvenance`, `runner/results.ts#portableProvenanceFields`, `validity/production-verifiers.ts#createProductionVerifiers`, `_elysia/app/src/sessions/observation.ts`.
- `resultProvenanceFingerprint` → `runner/results.ts#createRunResultRecord`, `validateRunResultRecord`.
- `verifySealedRunResultRecord` → `runner/results.ts#asRunResultRecordView`, `validateRunResultRecord`.
- `assertPublicArtifactDisclosesNoSeed` → `runner/results.ts#writeLeaderboard`, `writeLeaderboardStrict`, `validity/disclosure.ts#assertSeedDisclosure`, `assertSeedDisclosureStrict`, `season/reports.ts`.
- `scoreFarmRun` → `persistence/run-store.ts#scoreRunAtStop`, `season/attempt.ts`, `runner/scripted.ts`, `runner/personas.ts`, `validity/performance.ts`, and others.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/provenance-integrity.md#Canonical hashing` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/validity.md#Independent verifiers` | yes |

## Summary

- Anchors checked: 7; missing: 0; zero-caller: 0.
- Source-verified checks: hash reconstruction, live-caller coverage, schema acceptance, deterministic-run sealing.
- Runtime-probed checks: orientation visibility, NAV authority, seal, tamper, version binding, seed disclosure, production attempt.
- Blocking issues: none. All findings F1–F8 are fixed and covered by regression tests; the only unexecuted checks are the two 365-day runs omitted under the no-sweep rule.

