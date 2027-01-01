# Findings and fixes

Re-derived on 2026-12-29 from the current tree plus a fixed-seed runtime probe
(seed `1`) for `prompts/testing_prompts/39-seal-and-receipt-farmer.md`.

## Overall

All five provenance boundaries hold: private fields and seed-shaped values are
refused, sealed results and manifests recompute and reject edits, archive
verification detects tampering, elevator receipts are state-derived and refuse
replay, and the movement ledger stays capped at 256 rows. No secret leak and no
double credit was observed.

One medium-severity test-drift failure and two low/informational robustness
notes remain.

## F1 — Medium: leaderboard export test fails against the fail-closed manifest requirement

**Problem.** `bun test` fails one existing unit test:
`tests/unit/runner/results.test.ts` → `leaderboard results > persists immutable
score cards and exports a leaderboard from disk`. The test writes score cards
without a season manifest, then calls `exportLeaderboard(dataDir, 'season-1')`.
`writeLeaderboard` (`src/farmbench/runner/results.ts:1615`) calls
`committedPublicationSeeds` (`:1588`), which calls
`readSeasonManifest(..., { allowUnsealed: true, verifyArchives: false })`, and
throws when no manifest exists:

```
TypeError: public artifact seed check requires a season manifest to derive seeds
    at committedPublicationSeeds (src/farmbench/runner/results.ts:1601)
    at async writeLeaderboard (src/farmbench/runner/results.ts:1621)
    at async exportLeaderboard (src/farmbench/runner/results.ts:1496)
```

This matches the documented fail-closed rule
(`lat.md/provenance-integrity.md#Manifest and result sealing`: "fails closed
when no manifest-derived seed set is available"), so the source is behaving as
intended and the test fixture is stale.

**Evidence.** Targeted run: 51 tests across 6 files → 50 pass, 1 fail. The other
five files and all other `results.test.ts` tests pass.

**Fix (test-side).** In `tests/unit/runner/results.test.ts`, around the
"persists immutable score cards..." test (line ~267), write a season manifest
with `writeSeasonManifest(dataDir, 'season-1', attempts)` before calling
`exportLeaderboard`. The attempt list must carry a `seed` that is distinct from
`baseSeed` only if the test intends to assert a leak; otherwise base seeds are
public commitments. A minimal manifest whose `attempts` mirror the written
score cards restores the fixture.

**Do not** relax `committedPublicationSeeds` to silently accept a directory
without a manifest; that would remove the documented fail-closed publication
gate for seed hygiene.

## F2 — Low: raw-substring seed matching false-positives on short effective seeds

**Problem.** `assertPublicArtifactDisclosesNoSeed`
(`src/farmbench/runner/results.ts:832`) uses `canonicalStringify(...).includes(seed)`
and its JSON-escaped variants for every non-empty seed in the supplied set.
A short effective seed therefore matches unrelated numbers in the artifact.

**Evidence.** Direct probe:

```ts
assertPublicArtifactDisclosesNoSeed({ score: 100 }, ['1']);
// throws: public artifact discloses 1 operator seed(s)
```

The normal season pipeline avoids this because `effectiveSeedFor(base, 1)`
equals the base seed (filtered out by `publicationSecretSeeds` at `:1572`) and
replicate seeds are longer (`base:replicate:N`). A hand-built manifest with a
one-character effective seed not equal to its base seed would reject every
leaderboard containing that digit.

**Fix.** In `assertPublicArtifactDisclosesNoSeed` (`results.ts:844-855`), match
seeds as JSON string tokens (`JSON.stringify(seed)`) for short values (for
example `seed.length < 4`) and keep the raw-substring scan for longer values,
or document a minimum effective-seed length in
`src/farmbench/season/manager.ts#effectiveSeedFor`. Add a regression test that a
clean board passes with a short base seed and a short distinct effective seed is
handled deterministically.

## F3 — Info: result writes rely on schema rejection rather than `stripPrivateArtifactFields`

**Problem.** `writeRunResultRecord` (`src/farmbench/runner/results.ts:976`)
validates with `validateRunResultRecord` (`:469`) but does not call
`stripPrivateArtifactFields` itself. A `seed` field is currently refused because
the result schema forbids additional properties
(`Invalid run result record: / must NOT have additional properties`), so no leak
occurs today.

**Fix (defense-in-depth).** Either keep the schema's
`additionalProperties: false` as the primary gate (current behaviour) and add a
test asserting `writeRunResultRecord({ ...record, seed })` rejects, or call
`stripPrivateArtifactFields` before validation if silent stripping of unknown
fields is ever preferred. Do not do both without deciding whether a seeded
result should be rejected or sanitized.

## Notes

- No source, test, catalog, config or `lat.md/` file was modified by this
  audit; these are report-only findings.
- All other cited symbols and `lat.md` anchors resolve in the current tree, and
  every cited symbol has a live caller or is an intentionally pure helper.

---

## Implementation status (2026-12-31)

All three findings from the 2026-12-29 audit were cross-checked against the
current tree, fixed where needed, and verified with targeted tests.

### F1 — Medium: leaderboard export fixture must carry a season manifest

- **Status:** Implemented and verified.
- **Files / symbols changed:** `tests/unit/runner/results.test.ts` →
  `leaderboard results > persists immutable score cards and exports a
  leaderboard from disk` now writes a season manifest
  (`await writeSeasonManifest(dataDir, 'season-1', [])`) before calling
  `exportLeaderboard`, matching the fail-closed contract in
  `committedPublicationSeeds` (`src/farmbench/runner/results.ts`).
- **Evidence:** `bun test tests/unit/runner/results.test.ts` → 15 pass,
  0 fail (the previously failing fixture passes). No source relaxation was
  made: `committedPublicationSeeds` still throws
  `public artifact seed check requires a season manifest to derive seeds`
  when no manifest exists.
- **Intentional behavior change:** none; the test fixture was brought in line
  with the documented fail-closed publication gate.

### F2 — Low: short effective seeds are matched as JSON tokens, not substrings

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/runner/results.ts` →
  `assertPublicArtifactDisclosesNoSeed` plus the new
  `SHORT_SEED_SUBSTRING_LENGTH = 4` constant. Seeds shorter than four
  characters are now matched only as a complete JSON string token
  (`JSON.stringify(seed)`), so a one-character seed no longer collides with
  ordinary numbers or keys inside canonical JSON. Seeds of four or more
  characters keep the existing substring plus JSON-escaped substring scan that
  also catches a seed embedded in free text.
- **Regression test:** `tests/unit/runner/results.test.ts` →
  `short effective seeds are matched as JSON tokens, not substrings` asserts
  `assertPublicArtifactDisclosesNoSeed({ score: 100 }, ['1'])` and a free-text
  `planted with 1` are accepted, while `{ note: '1' }`, `['1']` and a longer
  `planted with long-seed` are still rejected.
- **Evidence:** `bun test tests/unit/runner/results.test.ts` (15 pass, 0 fail)
  and `bun test tests/unit/validity/scoring-validity.test.ts
  tests/unit/runner/results.test.ts` (28 pass, 0 fail).
- **Intentional behavior change:** for seeds shorter than four characters, a
  raw substring match (including in free text) is no longer sufficient; only an
  exact JSON string value counts. Long seeds retain full substring detection.

### F3 — Info: result writes reject a `seed` field through the schema gate

- **Status:** Implemented and verified.
- **Files / symbols changed:** no production change was needed — the schema's
  `additionalProperties: false` gate in `validateRunResultRecord` is kept as
  the primary contract. A regression test was added in
  `tests/unit/runner/results.test.ts` →
  `writeRunResultRecord rejects an added seed field instead of writing it`,
  asserting the write rejects with
  `/must NOT have additional properties/` and leaves the data directory empty.
- **Evidence:** `bun test tests/unit/runner/results.test.ts` (15 pass, 0 fail).
- **Intentional behavior change:** none; seeded result records continue to be
  rejected rather than silently stripped.

### Verification re-run against the current tree

The fixed-seed probe
`prompt_results/testing-readiness/seal-and-receipt-farmer/probe-seal-and-receipt.seed1.ts`
was re-run (`bun .../probe-seal-and-receipt.seed1.ts`, exit 0). Every objective
matched the stored audit output except `receipt.navDeltaFirst`, which is now
`0` (`-4000` at audit time) because the synthetic lot's book-value settlement
changed in the tree; the receipt code, cash credit, replay refusal, seals,
archive verification and movement cap outputs are unchanged.

Two failures in `tests/unit/engine/herd-value-and-cap-fixes.test.ts`
(`fractional mass lots pass the hub`, `subscription source sets compare
element-wise`) are outside this report's findings and were pre-existing drift in
the shared tree; they were not touched.
