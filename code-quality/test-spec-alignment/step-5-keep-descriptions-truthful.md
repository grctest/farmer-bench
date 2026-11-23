# Step 5 — Keep descriptions truthful (PROPOSED only)

Spec prose must track the assertions actually present. Four drift classes were found; all fixes
below are **proposed text** for the later implementation request.

## 5.1 Hard validation failure: overlong leading paragraph (finding F-05)

`lat.md/tests/unit-engine.md:1917` (section `:1915`) is 321 characters against the 250 limit.
Proposed replacement paragraph (243 chars, preserves all six behaviours so no coverage is
dropped):

```markdown
Verifies P0 contract integrity: caller floor/basis terms are clamped, calibrated fees resist overrides, shortfalls set a default marker and buyback payable, appeals need evidence, force-majeure reads share state, and shrink is not a shortfall.
```

If the split in [step 4](step-4-split-over-broad-specs.md) is adopted instead, use the narrower
171-char paragraph proposed there; do not keep both descriptions on one leaf.

## 5.2 Unexpanded template literals in three descriptions (finding F-08)

| Spec location | Current text fragment | Ground truth in the test | Proposed fragment |
|---|---|---|---|
| `lat.md/tests/unit.md:41` | `${f} matches ${re.source}: false` | `tests/unit/parallel-no-clock.test.ts:9-14,32-43` scans 7 spatial/parallel/grid files for `Date.now`, `new Date`, `Math.random`, `performance.now` and asserts every regex yields `false` | `spatial/parallel and grid source files contain no wall-clock or unseeded-randomness call` |
| `lat.md/tests/unit-runner.md:305` | `3 days, ${executionPath} path: ticks === days * 4` | `tests/unit/runner/phase-ownership.test.ts:29-30` iterates `['dispatcher','direct']` | `for both dispatcher and direct paths, 3 days yields ticks === days * 4` |
| `lat.md/tests/unit-persistence.md:65` | `migrates schema version ${version} and backfills its snapshot` | `tests/unit/persistence/run-store.test.ts:113-114` iterates `[1, 2, 4]` | `migrates legacy schema versions 1, 2 and 4 and backfills each snapshot` |

These are not cosmetic: a reader cannot act on `${f} matches ${re.source}`, and the rule at
SKILL.md:38-40 requires the first paragraph to be the section's identity.

## 5.3 Stale `Covers … with N tests` counts (finding F-07)

The count line is generated metadata; when a describe is reorganized the number rots. Method:
sum declared counts per test file from `Covers [[tests/…]] with N tests`, compare with
`^\s*test\(` calls in the file. **39 of 368** referenced files disagree; most are +1…+3 drift,
but several are large. Verified outliers:

| Spec | Declared | Actual | Evidence |
|---|---:|---:|---|
| `lat.md/tests/unit-tools.md:55` `one-off task dispatch ()` | 16 | 4 | `tests/unit/tools/delegation-supervision.test.ts:32-169` has 4 `test(` calls; the other 12 rows of that file's describes are attributed to sibling specs whose own counts sum to 28 total vs 16 actual |
| `unit-tools.md` (all 7 delegation-supervision leaves) | 28 | 16 | same file; groups at `:202,262,348,400,461,539` |
| `lat.md/tests/unit-engine.md` `crop animal expansion…` | 9 | 15 | `tests/unit/engine/crop-animal-expansion.test.ts` |
| `lat.md/tests/unit-runner.md` `apiary tools` | 9 | 14 | `tests/unit/runner/apiary-tools.test.ts` |
| `lat.md/tests/unit-engine.md` `specialty settle…` | 6 | 10 | `tests/unit/engine/specialty-settle-input.test.ts` |
| `lat.md/tests/unit-engine.md` `scheduler-gate…` | 9 | 13 | `tests/unit/engine/scheduler-gate.test.ts` |

**Caveat before mass-editing:** `tests/integration/providers-live.test.ts` shows declared 2 /
literal `test(` 0 because both tests use `test.skipIf(…)` (`:52,:73`); its spec count of 2 is
correct. Likewise `test.each`/looped tests can differ from a naive count. Proposed fix:
recompute counts **per covered describe block**, not per file, and only change a number after
that block-level check.

## 5.4 Heading / description mismatches and malformed names (finding F-09)

- `lat.md/tests/unit-providers.md:21` heading `core tool argument cheat-sheet` vs description
  at `:23` `Verifies the provider prompt names the core mutation arguments…`. Proposed: retitle
  the heading `provider prompt core mutation cheat-sheet` (or rewrite the description to talk
  about a cheat-sheet) — one name must be authoritative.
- `lat.md/tests/unit-providers.md:45` heading `provider observer events match batch outcomes`
  vs `:47` `Verifies provider observer events match outcomes…`; proposed to drop `batch ` from
  the heading.
- `lat.md/tests/unit-engine.md:807` `## / chains data, walking and season orchestration` and
  `:1945` `## / action-tool execution` carry a stray leading `/`. Proposed: `chains data, walking
  and season orchestration` and `action-tool execution`. **Careful:** the code reference at
  `tests/unit/engine/events-chains-e.test.ts:239` targets the current string verbatim, so the
  ref must be updated in the same change or the section becomes dangling.
- 24 headings end in empty `()` (`unit-tools.md:51,57,63,69,75,81,87,165,171,177,183,189,195,201,207,213,219`;
  `unit-engine.md:2589,2595,2601,2607,2613,2619`; `unit-runner.md:165`). The parentheses are
  literal in the corresponding `describe(...)` names, so retitling requires editing both the
  spec heading and the `@lat:` target in the same change. Proposed: strip ` ()` from the pair,
  e.g. `one-off task dispatch ()` → `one-off task dispatch` in both
  `lat.md/tests/unit-tools.md:51` and `tests/unit/tools/delegation-supervision.test.ts:32` plus
  its `@lat:` target.

## 5.5 What must not change

No test assertion, fixture, seed or golden hash is proposed for modification. In particular
`tests/golden/**` fixtures and comparability notes are untouched (prompt §5 scope guardrail).
The failing assertion at `tests/unit/agent-readiness-v2-crossfile.test.ts:56` is a separate
product/behaviour fix, not a spec-alignment fix; this audit only records that the group is also
unlinked.
