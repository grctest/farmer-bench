# Findings and fixes - publication gate

Ranked Critical / High / Medium / Low. No Critical findings. Evidence classes: source-verified (file:line), committed-artifact, runtime-probed, historical. No dispatcher probe was authorized, so nothing here is runtime-probed.

## F-01-01 - Release publish step cannot satisfy V1/V3 verifiers

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `scripts/release.ts#RELEASE_COMMANDS` (`scripts/release.ts:158-169`), `src/farmbench/validity/publish-gate.ts#verifierInputFromArgs` (`publish-gate.ts:190-229`), `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`production-verifiers.ts:68-105`), `src/farmbench/validity/gates.ts#evaluateFairness` (`gates.ts:681-736`), `#evaluateArchives` (`gates.ts:788-822`).
- **Why:** the release workflow invokes `bun run farmbench -- publish --evidence dist/validity-evidence.json` with no `--season-seed`, no `FARMBENCH_SEASON_SEED`, and no `--archive-dir`. `createProductionVerifiers` then returns `seasonSeedCommitment: null` and a `verifyArchive` that returns `null` for every run id. V1 requires `commitmentVerified`, and V3 fails every archive without a verifier result, so publication is refused. The same applies to the earlier `validity:gates --collect` step, which also passes neither seed nor archive dirs (`scripts/release.ts:140-157`).
- **Exact fix:** thread operator inputs into both release commands, e.g. add `--season-seed` (read from the operator env, never logged) and `--archive-dir <runId>=<dir>` entries to the `validity:gates --collect` and `publish` steps in `RELEASE_COMMANDS`; or fail the workflow before running them with an explicit "operator seed/archive dirs required" message. Do not weaken V1/V3.
- **Positive regression:** with `FARMBENCH_SEASON_SEED` set and a real archive dir, `dist/validity-evidence.json` carries matching v1/v3 rows, `productionVerifiersSatisfied` is true and publish reaches the remaining gates.
- **Negative regression:** with the seed unset, publish must still be refused with a reason naming V1/V3, and no artifact emitted.
- **Re-verified:** `scripts/release.ts:140-157,158-169` (neither the collect nor the publish step passes a seed, archive dir or board); `publish-gate.ts:190-229` (env fallback `FARMBENCH_SEASON_SEED` exists); `production-verifiers.ts:68-105,125-127`; `gates.ts:685-687,728-736,788-822` (source-verified).
- **Fix assessment:** Valid as written. Note the publish path already reads `FARMBENCH_SEASON_SEED` from the environment, so an operator-exported seed satisfies V1's commitment; archive dirs still require `--archive-dir` flags. The same fix must add a board for F-01-02.

## F-01-02 - V10 is always injected and fails without a board or v10 evidence

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/publish-gate.ts#evidenceFromInput` (`publish-gate.ts:149-161`), `src/farmbench/validity/gates.ts#evaluateRankedSample` (`gates.ts:570-581`), `src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS`.
- **Why:** `evaluatePublicationGate` always sets `v10` to `rankedAttemptCount ?? input.rankedAttemptCount ?? 0`. `evaluateRankedSample` fails when the count is below `MIN_RANKED_ATTEMPTS` (5). The release publish command passes no `--board`, so unless the flattened evidence JSON already contains `v10.rankedAttemptCount >= 5`, V10 fails and `report.publishable` is false. This is silent: the operator sees a generic gate failure.
- **Exact fix:** either pass `--board <ranked board>` in the release publish step, or only add `v10` when a board/evidence count is actually supplied (and let the strict profile require it via `STRICT_RELEASE_GATE_IDS`).
- **Positive regression:** `farmbench publish --evidence e.json --board board.json` with a 5-run board passes V10.
- **Negative regression:** a one-run board (`runCount: 1`) must still fail V10 with `rankedAttempts=1; minimum=5`.
- **Re-verified:** `publish-gate.ts:149-161`; `gates.ts:534-536,570-581`; `rankability.ts:9`; `evidence.ts:327` (a supplied `v10.rankedAttemptCount` in the evidence JSON also survives normalization) (source-verified).
- **Fix assessment:** Valid as written. The second option (only inject `v10` when a board/count is supplied) restores the documented conditionality (`lat.md/scoring.md:49`) but then the release publish step no longer exercises V10 in the default profile; the strict profile still requires it.

## F-01-03 - V2/V4/V5/V7/V8 are self-attested, with no verifier hook

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#ValidityVerifiers` (`gates.ts:100-125`), `#evaluateValidityGates` (`gates.ts:469-533`).
- **Why:** only V1, V3, V6, V9, V11 and V13 consume verifier hooks. V2 (outcome handling), V4 (golden coverage), V5 (reference policy), V7 (dominance) and V8 (calibration) trust the supplied JSON booleans/numbers. A hand-authored `v5: {ticks: 1460, navCents: 1, viable: true}` passes even though no 365-day reference run happened. This is partly documented ("V1, V3, V9 and V13 fail closed without them", `lat.md/validity.md:65`), but it means the majority of gate ids are not independently recomputed.
- **Exact fix:** add optional verifier hooks for V2/V4/V5/V7/V8 (`verifyOutcomes`, `verifyGolden`, `verifyReference`, `verifyDominance`, `verifyCalibration`) and supply them from `createProductionVerifiers`; require them on the publication path.
- **Positive regression:** a V5 section whose `navCents` disagrees with a recomputed reference run must fail.
- **Negative regression:** omitting the V5 verifier must render V5 non-passing on the release path (as V1 does today).
- **Re-verified:** `gates.ts:100-125` (ValidityVerifiers), `:469-533` (only V1/V3/V6/V9/V13 consume hooks in the always-on set), `:746-786` (V2), `:825-838` (V4), `:841-854` (V5), `:889-899` (V7), `:906-927` (V8) (source-verified).
- **Correction to scope:** V12 also has an optional `verifyProfileParity` hook (`gates.ts:611-618`), but `createProductionVerifiers` never supplies it (`production-verifiers.ts:98-113`), so a disclosure section declaring a profile is unverifiable in production. V2/V4/V5/V7/V8 remain verifier-free as stated.
- **Fix assessment:** Valid as written.

## F-01-04 - V12 (seed disclosure and prompt parity) is optional in the default profile

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#evaluateValidityGates` (`gates.ts:540-551`), `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`publish-gate.ts:72-80`), `src/farmbench/validity/gates.ts#STRICT_RELEASE_GATE_IDS` (`gates.ts:301-315`).
- **Why:** V12 is appended only when `evidence.disclosure` is supplied. The default publication profile does not require it; only `profile: 'strict'` demands all thirteen ids. A default publish can therefore omit seed-disclosure and prompt-parity checks. `lat.md/design-decisions.md:63` documents this ("omitting a conditional section removes that check rather than failing it"), but for a fairness lens it is a real residual gap.
- **Exact fix:** make V12 mandatory on the publication path (add it to `MANDATORY_GATE_IDS` once disclosure evidence is required), or always synthesize a failing V12 when disclosure is absent instead of omitting it.
- **Positive regression:** valid disclosure evidence yields a passing V12.
- **Negative regression:** absent disclosure in the default profile must fail rather than silently drop V12.
- **Re-verified:** `gates.ts:287-298` (V12 not mandatory), `:540-551` (V12 only when disclosure supplied), `publish-gate.ts:72-80`, `:301-315` (STRICT_RELEASE_GATE_IDS) (source-verified).
- **Fix assessment:** Valid as written.

## F-01-05 - `assertFairnessSettings` and `buildSeedDisclosure` have no production caller

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/disclosure.ts#assertFairnessSettings` (`disclosure.ts:223`), `#buildSeedDisclosure` (`disclosure.ts:135`).
- **Why:** a grep over `src/farmbench` finds only their declarations; the only other references are in `tests/unit/validity/scoring-validity.test.ts`. `lat.md/validity-evidence.md:27` cites `assertFairnessSettings` as pinning fairness, yet nothing in the release path calls it. V1 reimplements the same comparison inline (`gates.ts:653-743`), so the two can drift.
- **Exact fix:** either call `assertFairnessSettings` from the V1 evidence assembly path, or delete it and point the docs at `evaluateFairness`; same for `buildSeedDisclosure`.
- **Positive regression:** V1 and the helper must agree on a divergent-knob fixture.
- **Negative regression:** removing the helper must not change any gate verdict.
- **Re-verified:** `disclosure.ts:135,223` (source-verified). Precision correction: `buildSeedDisclosure` is referenced only by `tests/unit/validity/scoring-validity.test.ts:52,307`; `assertFairnessSettings` has no reference at all outside its declaration.
- **Fix assessment:** Valid as written.

## F-01-06 - Docs call a private constant authoritative

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#GATE_NAMES` (`gates.ts:270`), cited in `lat.md/validity.md:9`.
- **Why:** `GATE_NAMES` is a module-private `const`; an agent or external script cannot import it, so the documented "authoritative" table is not part of the public surface.
- **Exact fix:** export `GATE_NAMES` (and re-export it from the validity barrel) or change the doc to reference `ValidityGateId` instead.
- **Positive regression:** `import { GATE_NAMES } from .../gates.ts` typechecks.
- **Negative regression:** no runtime behavior change.
- **Re-verified:** `gates.ts:270` (module-private `const GATE_NAMES`); `lat.md/validity.md:9` (source-verified).

## F-01-07 - Hard-coded `coveragePass: true` in the collection artifact

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `scripts/validity-gates.ts#runCollection` (`scripts/validity-gates.ts:669-681`).
- **Why:** the artifact reports `coveragePass: true` unconditionally. It does not enter `publishable`, but it is a misleading advisory field and the kind of constant the docs elsewhere warn against.
- **Exact fix:** derive it from `collectExecutedCoverageEvidence()`/`collectCoverageEvidence()` or remove the field.
- **Positive regression:** a missing metamorphic id yields `coveragePass: false`.
- **Negative regression:** on a complete suite it stays true.
- **Re-verified:** `scripts/validity-gates.ts:672` (`coveragePass: true` literal) (source-verified).

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 3 |
| Low | 3 |

## New findings (enhancement pass)

## NEW-01 - Low - A declared portable seal that does not match is advisory

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`publish-gate.ts:97-104,114-115`); decision at `:76-80`; recomputation `production-verifiers.ts#verifyPortableSeal` (`:130-144`).
- **Why:** when the evidence declares a portable seal, the gate recomputes it and reports `{ declaredSeal, recomputedSeal, matches }`, but `allowed` never consults `matches`. A tampered provenance record with a stale declared seal is still publishable if the gates pass. `lat.md/validity.md:87` documents it as advisory, but it is an integrity check that cannot change a decision.
- **Exact fix:** deny (or set `strictProfileFailed`) when `declaredSeal` is non-empty and `matches === false`; keep the pass-through when no seal is declared. Alternatively enforce it only under the strict profile and say so in the docs.
- **Positive regression:** tampered provenance plus a declared seal yields `allowed: false` with a reason naming the seal mismatch.
- **Negative regression:** no declared seal leaves the decision unchanged; a matching seal is allowed.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-01-01 | Confirmed (High) |
| F-01-02 | Confirmed (Medium) |
| F-01-03 | Confirmed (Medium); scope note: V12 has an unsupplied profile-parity hook |
| F-01-04 | Confirmed (Medium) |
| F-01-05 | Confirmed (Low); test-reference detail corrected |
| F-01-06 | Confirmed (Low) |
| F-01-07 | Confirmed (Low) |
| NEW-01 | New - Low - unmatched declared portable seal is advisory |

Counts: confirmed 7, corrected 0, invalidated 0, superseded 0, needs-runtime 0,
new 1. Verdict unchanged: Partially functional.
