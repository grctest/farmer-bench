# Findings and fixes

## Medium

### F1. `assertPublicArtifactDisclosesNoSeed` accepts an empty seed set

- **Evidence:** `bun /tmp/fbprobes/internals.ts` → `assertPublicArtifactDisclosesNoSeed({ ok: 1 }, [])` did not throw, while a leaked seed did throw.
- **Impact:** a publication path with no derived manifest seeds would scan against an empty set and pass, contrary to "publication fails closed when no manifest-derived seed set is available".
- **Fix:** in `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed`, throw when `seeds.length === 0` (optionally gated for unit fixtures), and keep the non-array type guard.

## Low

### F2. Cache verification compares only six scalar fields

- **Evidence:** `src/farmbench/engine/observe.ts#cachedObservation` under `FARMBENCH_VERIFY_CACHE=1` compares tick/day/phase/cash/nav only; deep fields are not compared.
- **Mitigation:** `createRun` states are frozen, so the in-place mutation path is not currently reachable (probe hit `TypeError` on assignment).
- **Fix:** if state mutability ever expands, compare `canonicalHash(state)` instead of scalars under verification.

### F3. `currentDayTranscript` / `recordTranscriptEntry` comment vs persistence trim

- **Evidence:** direct `recordTranscriptEntry` caps at 5,000 without persistence; persisted sessions trim in `commitSessionPhase`. Both paths are correct, but the cap depends on the caller using commit for persistence.
- **Fix:** none required; the split is documented in `lat.md/runner-internals.md#Turn transcripts`.

### F4. API-only result helpers

- **Evidence:** `createRunResultRecord` is consumed by season attempt code; standalone provenance/seed helpers are exercised by tests and CLI publication paths. No missing production caller was found for the named runner-internals helpers, except `driverRealismReport` (covered in the lifecycle audit).
- **Fix:** none in this scope.

## Implementation status

### F1. `assertPublicArtifactDisclosesNoSeed` accepts an empty seed set — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed`: the seed check now throws `TypeError: public artifact seed check requires an explicit non-empty seed set` when `seeds` is not an array or contains no non-empty string. Publication callers that already proved the manifest/attempts carry seeds pass `{ allowEmptySeedSet: true }` so an all-public base-seed season (where the secret subset is legitimately empty) still publishes.
  - `src/farmbench/runner/results.ts#publicationSecretSeeds`: fails closed (`TypeError: public artifact seed check requires a season manifest to derive seeds`) when the manifest yields no seed value at all.
  - `src/farmbench/runner/results.ts#writeLeaderboard`, `#writeLeaderboardStrict`: pass `allowEmptySeedSet: true` after manifest derivation.
  - `src/farmbench/season/reports.ts#reportPublicationSeeds`: fails closed when options yield no seed values; `writeSeasonReport` passes `allowEmptySeedSet: true` after derivation.
- **Tests/evidence:**
  - `tests/unit/runner/results.test.ts` new tests `empty seed sets fail closed instead of scanning nothing` and `publication fails closed when no manifest-derived seed set is available`.
  - Updated stale fixtures that published an empty manifest/report with no seeds (`persists immutable score cards and exports a leaderboard from disk` now writes a seeded manifest; `enh-slice-24` report writes pass explicit `seeds`).
  - `bun test tests/unit/runner/results.test.ts` → 17 pass / 0 fail.
  - `bun test tests/unit/engine/enh-slice-24.test.ts` → 14 pass / 0 fail.
  - `bun test tests/unit/season/orchestration-report.test.ts -t "executes the declared matrix"` → 1 pass.
  - `bun test tests/unit/validity/scoring-validity.test.ts -t "seed commitment disclosure"` → 1 pass.
- **Behavior change / comparability impact:** publication with no derivable seed set now throws instead of scanning an empty set. All-public base-seed seasons (e.g. `runCount: 1`) still publish because the derivation proved the seed set exists. No golden/reference artifacts were regenerated.

### F2. Cache verification compares only six scalar fields — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/observe.ts#observationViewDrifted`: compares the complete cached `Observation` against a fresh build (`JSON.stringify`), used in both the cache-hit (`FARMBENCH_VERIFY_CACHE=1`) and the state-stamp-mismatch branches of `#cachedObservation`.
  - `lat.md/runner-internals.md` (Observation and result caching section): verifier now documented as comparing the full view.
- **Tests/evidence:**
  - `tests/unit/engine/observe-cache.test.ts` new test `negative: a deep in-place mutation under verification throws without scalar drift` mutates `fields[0].soil.nitrateNitrogenKgHa` and asserts `CanonicalCacheMutationError` with unchanged tick/cash/NAV.
  - `bun test tests/unit/engine/observe-cache.test.ts` → 5 pass / 0 fail.
- **Behavior change / comparability impact:** none for normal runs; verification-only path is stricter.

### F3. `currentDayTranscript` / `recordTranscriptEntry` comment vs persistence trim — No change required (verified)

- **Status:** Already fixed / no defect. The split (in-memory cap in `recordTranscriptEntry`, persisted trim in `commitSessionPhase`) remains correct and documented in `lat.md/runner-internals.md#Turn transcripts`. No code change.

### F4. API-only result helpers — No change required (verified)

- **Status:** Already fixed / no defect. `createRunResultRecord`, provenance/seed helpers have live callers (`src/farmbench/season/attempt.ts`, `src/farmbench/runner/results.ts#writeLeaderboard`/`#writeLeaderboardStrict`, `src/farmbench/season/reports.ts#writeSeasonReport`). No missing caller found.

### Regression follow-up — manifest seed derivation induced a 2-module import cycle — Fixed

- **Evidence:** `bun run cycles` reported `import cycle (2 modules): src/farmbench/runner/results.ts / src/farmbench/season/manifests.ts`. The new manifest-derived seed publication logic made `results.ts` import `season/manifests.ts` while `manifests.ts` imported `portableProvenanceHash` from `results.ts`.
- **Fix:** moved the portable provenance projection/hash implementation to a new lower-level module `src/farmbench/runner/portable-provenance.ts`. `src/farmbench/runner/results.ts` keeps the exported `portableProvenanceFields` / `portableProvenanceHash` declarations as thin wrappers (so documented symbols and API surface stay intact), and `src/farmbench/season/manifests.ts` imports the new module. The fail-closed seed checks in `assertPublicArtifactDisclosesNoSeed` and `publicationSecretSeeds` are unchanged.
- **Verification:** `bun run cycles` no longer reports the `runner/results.ts` ↔ `season/manifests.ts` cycle (a pre-existing unrelated 16-module runner/tools/validity cycle remains); `bun test tests/unit/runner/results.test.ts` (17 pass) and `tests/unit/season/manifest-seal.test.ts` (4 pass); `bunx biome check` on the three touched files; narrow `tsc` exit 0; `lat check` no longer reports broken links for the portable provenance symbols; `bun run api:check` unchanged at 1126 exports.

### Stage 06 follow-up test — Already present and verified

- `tests/unit/runner/invoke-guards.test.ts` already contains `an explicit readOnly flag wins over the get_ name prefix` covering `readOnly: false` on `get_advice`. No change needed.
