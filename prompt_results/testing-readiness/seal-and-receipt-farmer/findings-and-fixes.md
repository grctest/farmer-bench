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
