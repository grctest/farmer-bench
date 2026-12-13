# Findings and fixes

Ranked by severity, source-verified only. Summary: 0 High, 0 Medium, 5 Low.
The comparability core is sound; the findings are stale premises, one legacy
compatibility gap, one library-API escape and one evidence-coverage gap.

---

## D-12-01 - Low - The audit premise names symbols that no longer exist

**Area:** ruleset contract.

**Evidence:** `parseRulesetId`, `STANDARD_SPATIAL` and `REALISM_SPATIAL` are
absent from `src/`, `tests/` and `scripts/`. `RulesetId` is the one-value union
`'realism_v1'` (`src/farmbench/engine/state/advanced-systems-state.ts:18`),
`resolveRunConfig` always stamps it (`run-config.ts:241`), and there is no
`--ruleset` switch (`README.md:11-14`).

**Why it matters:** an auditor following the prompt would look for a
standard-vs-realism comparison that cannot exist, and might wrongly conclude
the contract is untested rather than replaced.

**Exact fix:** no code change. Update the prompt/design text to describe the
single-mode contract and the canonical-omission compatibility rule; keep
`SPATIAL_DEFAULTS`/`resolveSpatialConfig` as the live references.

**Regression scenarios:**
- Positive: the prompt cites `resolveRunConfig` and `SPATIAL_DEFAULTS` and the
  audit finds them.
- Negative: no source symbol is reintroduced just to satisfy prose.

---

## D-12-02 - Low - Legacy states stamped `rulesetId: 'standard'` fail verification

**Area:** legacy compatibility.

**Evidence:** `src/farmbench/engine/state/invariants-advanced-systems.ts:413`
rejects any present rulesetId other than `realism_v1`, and
`src/farmbench/persistence/run-manifest.ts:105-106` accepts only `undefined`
or `realism_v1`. `RulesetId` no longer admits `'standard'`
(`advanced-systems-state.ts:18`). Old snapshots with the field omitted still
load; ones that stamped the retired id fail `assertStateInvariants` on read.

**Why it matters:** the persistence story is forward migrations of old stores,
and this is a hard rejection of a state the engine itself wrote in an earlier
version - an archive could be hash-valid but unverifiable.

**Exact fix:** in `parsePersistedState`/restore (or a new migration), normalize a
legacy `rulesetId: 'standard'` to `realism_v1` before invariants run, while new
writes stay pinned. If normalization is unwanted, accept `'standard'` as a
legacy alias in the invariant and in `verifyRunManifest` but refuse it on the
write path.

**Regression scenarios:**
- Positive: a legacy snapshot stamped `standard` verifies and loads with the
  normalized id, and its state hash is unchanged (normalization before hashing
  would change it - normalize only the decoded in-memory config, not stored
  bytes).
- Negative: a new run can never write `standard`; a forged manifest with it is
  still rejected on publication.

---

## D-12-03 - Low - The library API still allows zones/grid to be disabled under `realism_v1`

**Area:** single-mode enforcement.

**Evidence:** `resolveSpatialConfig` (`run-config.ts:119-131`) accepts
`zonesEnabled: false`/`gridEnabled: false`, and the invariant
(`invariants-advanced-systems.ts:405-409`) checks only booleans and cell size.
`createRun` forwards an optional spatial selection, so a library caller can
build a realism-labelled run with the realism data off, contradicting
`lat.md/architecture.md` ("Every run uses the same single realism mode").

**Why it matters:** a run labelled `realism_v1` but lacking zones/grid is a
silent comparability break, exactly what the ruleset contract is meant to stop.

**Exact fix:** if the single mode is absolute, have `resolveRunConfig` force
`SPATIAL_DEFAULTS` for persisted runs and expose test-only spatial overrides
outside the run-config invariant; otherwise document the library escape
explicitly as a fixture path and have `applyRunConfigToState` mark such runs
non-publishable.

**Regression scenarios:**
- Positive: `createRun({spatial: {zonesEnabled: false}})` either throws or is
  stamped non-comparable, and cannot reach a leaderboard.
- Negative: `cellM: 5` fixture runs and default runs are unchanged.

---

## D-12-04 - Low - Stream isolation is not represented in the metamorphic evidence

**Area:** evidence coverage.

**Evidence:** `METAMORPHIC_RELATIONS` (12 ids) contains no relation that
changes one domain's draws and asserts another domain's output is unchanged;
isolation evidence lives in `tests/unit/rng-isolation.test.ts` per
`lat.md/testing.md` and in the address design
(`src/farmbench/core/rng.ts:96-120`). V13's metamorphic coverage validates only
the 12 enumerated ids.

**Why it matters:** the prompt's explicit probe "(d) modified domain draws ...
a change in weather must not perturb markets" has no published artifact in the
metamorphic family.

**Exact fix:** add a relation `stream-isolation` to
`METAMORPHIC_RELATIONS` and `REQUIRED_METAMORPHIC_IDS` that draws markets under
two weather seeds (and weather under two market seeds) and asserts equality, or
explicitly cite the unit test in the evidence report so the claim is traceable.

**Regression scenarios:**
- Positive: a deliberately coupled implementation fails the new relation.
- Negative: the existing 12 relations and their seed counts are unchanged.

---

## D-12-05 - Low - Version documentation drift (0.1.0 vs 0.1.1)

**Area:** provenance pins.

**Evidence:** `src/farmbench/version.ts` publishes `VERSION` and
`ENGINE_VERSION` as `0.1.1`, while `lat.md/public-api.md` (Versioning) says
both are `0.1.0`.

**Why it matters:** the engine build identity is published in provenance, so a
stale doc makes evidence harder to cross-check even though no hash changes.

**Exact fix:** update the lat.md sentence to 0.1.1, or make the doc reference
the constant instead of the literal.

**Regression scenarios:**
- Positive: docs and `version.ts` agree after the edit.
- Negative: no state hash, archive root or provenance digest changes.
