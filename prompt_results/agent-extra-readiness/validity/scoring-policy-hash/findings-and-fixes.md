# Findings and fixes

Severity-ranked. Every finding cites either a live-caller chain (file:symbol plus concrete callers) or a `--seed 1` / harness probe result. Fixes are exact file/symbol-level changes; none were implemented by this audit.

## F1 (CRITICAL) — Sealed results are not anchored to the authoritative scoring policy hash

**Observed probe** (`--seed 1` sealed record, `.audit-harness.ts` / `.audit-harness2.ts`):

```
VERIFY_TAMPER_SCORING_HASH=REJECTED: ... fingerprint does not match
VERIFY_RECOMPUTED_FINGERPRINT_SCORING_TAMPER=ACCEPTED
VALIDATE_RECOMPUTED_HASH_TAMPER=ACCEPTED
VERIFY_RECOMPUTED_HASH_TAMPER=ACCEPTED
```

**Why**: `src/farmbench/runner/results.ts#verifySealedRunResultRecord:571-612` recomputes only `resultProvenanceFingerprint(sealed.provenance)` (`:580-587`) and checks provider/modelKey (`:603-610`). It never imports or compares `SCORING_POLICY_HASH` from `src/farmbench/engine/scoring.ts:391`. `resultProvenanceFingerprint:564-568` hashes whatever object it is given, so a swapped `scoringHash` plus a recomputed fingerprint is indistinguishable from an authentic seal.

**Live-caller chain**: `writeRunResultRecord:765` and `loadRunResultRecords:786` → `readRunResultFile:1375` → `validateRunResultRecord:419` → `verifySealedRunResultRecord:425`; persistence sealer `src/farmbench/persistence/run-manager.ts:272-278` → `createSealedRunResultRecord:719`. The source of truth is only reached by `src/farmbench/season/attempt.ts#buildAttemptProvenance:291`.

**Fix**:
1. In `src/farmbench/runner/results.ts`, import `SCORING_POLICY_HASH` (and `SCORING_POLICY_VERSION`) from `../engine/scoring.ts`.
2. Add to `verifySealedRunResultRecord`, immediately after the fingerprint check:
   `if (sealed.provenance.scoringHash !== SCORING_POLICY_HASH) throw new TypeError('Invalid sealed run result: scoring policy hash is not authoritative')`.
3. Apply the same comparison in `createSealedRunResultRecord:723` and `validateResultProvenance:486` so bad records fail at creation/read, not just at explicit verify.
4. Add `scoringPolicyVersion` to `ResultProvenanceSchema:156` and require it to equal `SCORING_POLICY_VERSION` (see F6 companion), with an explicit migration list for older artifacts.

## F2 (HIGH) — Seed-disclosure enforcement is not wired into the production artifact writers

**Live-caller chain**: `src/farmbench/validity/disclosure.ts#assertSeedDisclosure:38` has **no production callers** (grep over `src/` found only the definition and `tests/unit/validity/scoring-validity.test.ts:309,317`). The two real publishers call the lower-level assertion without seeds: `src/farmbench/runner/results.ts#writeLeaderboard:1224` (`assertPublicArtifactDisclosesNoSeed(leaderboard)`) and `src/farmbench/season/reports.ts#writeSeasonReport:296` (`assertPublicArtifactDisclosesNoSeed(report)`).

**Probe**: `SEED_LEAK_NO_SEED_LIST=ACCEPTED` for `{schemaVersion:1, note:'seed 1 used'}`; `SEED_LEAK_WITH_SEED_LIST=REJECTED`. So the production calls cannot catch a seed value placed under a public key.

**Fix**: thread the committed seed set (or its values) into `writeLeaderboard` and `writeSeasonReport` via an options parameter, and call `assertSeedDisclosure({seed, commitment, publicArtifacts:[...], ...})` (or `assertPublicArtifactDisclosesNoSeed(artifact, seeds)`) with the real seed list. Make the `season` CLI report writer pass the same seed set used in `season/manager.ts#commitSeasonSeedSet`.

## F3 (HIGH) — Independent verifiers are dropped by the release decision

**Live-caller chain**: `src/farmbench/validity/gates.ts#validityReleaseReport:238-245` calls `evaluateValidityGates(evidence)` with no verifiers (`ValidityVerifiers` default `{}` at `:184`). Production callers of `validityReleaseReport`: `src/farmbench/validity/evidence.ts#validityEvidenceComplete:81` and `#missingEvidenceSections:89`, and `scripts/validity-gates.ts:105,175,293`. `evaluateValidityGates` itself supports verifiers (`gates.ts:182-235`, V1 `:191-194`, V3 `:206`) but only tests call it that way (`tests/unit/validity/validity-gates.test.ts:80-121`). `lat.md/validity.md#Independent verifiers` promises gates "recompute, not trust".

**Fix**: change `validityReleaseReport(evidence: ValidityEvidence, verifiers: ValidityVerifiers = {})` to forward `verifiers` to `evaluateValidityGates(evidence, verifiers)`, and propagate the verifiers from `collectAutomatedValidityEvidence`/`scripts/validity-gates.ts#...` into `validityEvidenceComplete` and `missingEvidenceSections`. Add a V9 evidence field for sealed-result verification so F1 failures can fail a gate.

## F4 (MEDIUM) — Seed assertion false-positives on short numeric seeds (including `--seed 1`)

**Probe**: `SEED_DISCLOSURE_SHORT_SEED_1=REJECTED: public artifact discloses 1 operator seed(s)` for `{schemaVersion:1, note:'value 1'}` with seeds `['1']`.

**Code**: `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed:650-653` uses `stripped.includes(seed)` with only a `seed.length > 0` guard. Any `--seed 1` artifact also contains `schemaVersion: 1`, `horizonDays: 365`, etc., so the canonical seed used throughout the README triggers a false leak.

**Fix**: replace substring matching with value-level comparison: walk the stripped artifact and compare each string/number leaf to the seed (exact or token-boundary match), or require a minimum entropy/length before substring matching and expose a strict mode for short seeds. Keep the `canonicalStringify(value) !== stripped` private-key check as-is.

## F5 (MEDIUM) — `verify-run` does not verify sealed result provenance or surface a blocking seal status

**Live-caller chain / probe**: `src/farmbench/cli/commands/verify-run.ts#runVerifyRun:9-65` calls only `assertStateInvariants:28`, `verifyRunManifest:37` and `verifyRunArchiveManifest:43`. Running `bun src/farmbench/cli.ts verify-run '/home/opencode/.local/share/farmbench/runs/~mock/~mock-model/~audit-season%3Amock-model%3A1%3A1'` returned `{"kind":"verify_run","ok":true,"runId":"audit-season:mock-model:1:1","archiveVerified":true}` even though the sealed v2 record is verified only by the self-referential check in F1.

**Fix**: in `runVerifyRun`, load result records via `loadRunResultRecords(dataDir, seasonId)` (or read the single `runResultFilePath`), call `verifySealedRunResultRecord` on each schemaVersion 2 record, add `sealVerified` to the output object, and return exit code 1 on a thrown verification error. Wire the same check into `src/farmbench/cli/commands/verify-bundle.ts#runVerifyBundleCommand` for portable bundles.

## F6 (MEDIUM) — `scoreFarmRun` does not consume the policy identity

**Live-caller chain**: `src/farmbench/engine/scoring.ts#scoreFarmRun:436-471` computes NAV/outcomes from `computeNav`/`forcedLiquidationBreakdown` but never references `SCORING_POLICY_HASH`, `SCORING_POLICY_VERSION` or the haircut tables by identity (the tables are consumed through the helpers). The identity enters solely via `src/farmbench/season/attempt.ts#buildAttemptProvenance:291`. So nothing ties "the rules actually used" to "the hash published" at scoring time: a future score-affecting change that forgets to bump the version would still produce a self-consistent seal (compounded by F1).

**Fix**: add a `policyHash: SCORING_POLICY_HASH` field to `FarmScoreBreakdown` (`scoring.ts:398-409`), populate it in `scoreFarmRun:462-470`, add it to `FarmScoreBreakdownSchema` (`runner/results.ts:107-119`), and have `verifySealedRunResultRecord` check it equals `provenance.scoringHash` and `SCORING_POLICY_HASH`. Alternatively add a module-load assertion tying `FORCED_LIQUIDATION_HAIRCUTS`, `RAW_HAIRCUTS` and the outcome-basis map to the recomposed hash.

## F7 (LOW) — Scoring identity is not orientable through the public tool surface

**Evidence**: `--help` and a grep of `src/farmbench/tools/**` + `src/farmbench/public/**` for `SCORING_POLICY_HASH|scoringHash|policyHash|scoringPolicy` returned no tool. The persona can only learn the hash/version/haircuts from source/docs, not from a tool call; the identity becomes visible only after the fact in a persisted artifact (F1 caveats apply).

**Fix**: add a read-only tool `get_scoring_policy` in `src/farmbench/tools/registry/` that returns `{ version: SCORING_POLICY_VERSION, hash: SCORING_POLICY_HASH, forcedHaircuts: FORCED_LIQUIDATION_HAIRCUTS, holdingBasis: 'par' }`, register it in `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, and surface it in `get_observation` for orientation.

## Non-findings (verified working)

- `FORCED_LIQUIDATION_HAIRCUTS` is inside the hash (`scoring.ts:393`) and consumed by the live forced-liquidation path (`scoring.ts:478`); recomposition/haircut probes true.
- `scoreFarmRun` produces both NAV bases and blocks caller-selected basis on bankruptcy (`scoring.ts:444-460`); `--seed 1` CLI runs produced deterministic hashes (1460 steps, `718082a3…` / `d10cbf01…`).
- Naive tamper detection works for fingerprint, score profit, modelKey and raw scoringHash changes.
- The `--seed 1` season wrote a v2 sealed record whose scoringHash equals the authoritative hash; sealing is a real state/non-no-op.
