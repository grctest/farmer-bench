# Stages 7-8 - Long-season check and evidence

Lens: over a fixed-seed season, does state stay decoupled from catalog edits, and is there
evidence that a held reference cannot silently mutate stored runs?

## Stage 7 - Long-season check (source reasoning, not re-probed)

Throughout a run, every tick crosses the same boundary:

```
endPhase (facade.ts:301)
  assertNoCatalogReferences(run.state, run.catalog)          // :307
  runTick(...)                                              // :343 caller
  detachCatalogReferences(advanced.state, run.catalog)       // :343-348
  assertNoCatalogReferences(advanced, run.catalog)           // :349
```

and every phase commit stores the post-detach state (`runner/phase-advance.ts:162-176`,
`204-...` -> `runner/session-commit.ts:84-116`). So within a season, no state that reaches the
store can carry a catalog identity (identity or fingerprint), and none can carry an object the
catalog owns by reference. Because the bundle is frozen, even a leak could not mutate catalog
data; the guard protects the inverse direction (state silently following a catalog edit).

The one-season invariant therefore holds for states that pass through `endPhase`. It does not
hold for a catalog edited between sessions on the replay path (CAT-01), where the state is not
re-validated against the catalog that produced it.

**Runtime not re-probed.** No 365-day season was run in this re-run.

## Stage 8 - Evidence and settlement

**Evidence classes available without runtime.**

- Committed tests: `tests/unit/engine/enh-slice-20.test.ts:42-88` (identity, shallow copy,
  scoping, type distinction, detach exemption) and
  `tests/property/engine/state-canonical.test.ts:130-162` (opening state clean, embedded row
  rejected, catalog-clone mutation does not change state hash).
- Source-verified caller chains as listed in `verification.md`.

**What is not shown.** No test or probe demonstrates the cross-session catalog-edit scenario
end-to-end through the CLI, and the replay path would not reject it. That is CAT-01.

**Verdict.** Settlement of this lens: the no-live-reference rule is structurally enforced on
the live run path, evidenced by unit/property tests; the stored-run-vs-edited-catalog evidence
is missing on replay. No held reference was found that silently mutates a stored run inside a
season.
