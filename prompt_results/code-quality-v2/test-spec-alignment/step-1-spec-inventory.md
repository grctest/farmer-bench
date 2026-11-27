# Step 1 — Spec inventory

Leading-paragraph audit of every enforced test-spec leaf section in `lat.md/tests/**`.

## Method

- Enumerated `lat.md/tests/*.md` excluding `lat.md/.cache/**`; parsed YAML frontmatter and `#` headings directly from the working tree (the `lat` CLI is unavailable — see F-03).
- A file is **enforced** when it carries `lat: require-code-mention: true`. A **leaf** is a heading with no deeper child heading before the next heading of the same or lower level.
- For each heading, extracted the first non-empty paragraph after it, stripped `[[wiki links]]` and inline markup, and measured length against the ≤250-character rule (`AGENTS.md`, `SKILL.md`).

## Frontmatter location (prompt/reality note)

The prompt (`code-quality-prompts/09-test-spec-alignment.md:11`) says `lat.md/tests/tests.md` is "the root spec and its `require-code-mention: true` frontmatter". **Reality:** `tests.md` is a plain index with no frontmatter; the frontmatter lives on all **17** per-suite files. `lat.md/testing.md:15` describes the model correctly ("Every test file has an enforced spec section under [[tests]] with `require-code-mention: true`").

## Inventory (17 enforced files, 785 leaves)

| Spec file | Leaves | Frontmatter | Notes |
|---|---:|---|---|
| `lat.md/tests/golden.md` | 2 | yes | clean |
| `lat.md/tests/integration.md` | 1 | yes | clean |
| `lat.md/tests/property-core.md` | 3 | yes | clean |
| `lat.md/tests/property-engine.md` | 18 | yes | clean |
| `lat.md/tests/unit.md` | 12 | yes | contains `${…}` residue (F-05), see step 5 |
| `lat.md/tests/unit-catalog.md` | 23 | yes | clean |
| `lat.md/tests/unit-cli.md` | 2 | yes | clean |
| `lat.md/tests/unit-core.md` | 11 | yes | target of proposed new leaf (F-01a) |
| `lat.md/tests/unit-engine.md` | 513 | yes | 2 stray `/` headings, 6 empty `()`; P0 spec (F-06) |
| `lat.md/tests/unit-persistence.md` | 13 | yes | `${…}` residue (F-05); target of proposed new leaf (F-01b) |
| `lat.md/tests/unit-providers.md` | 26 | yes | 2 heading/description mismatches (prior F-09; low) |
| `lat.md/tests/unit-runner.md` | 77 | yes | `${…}` residue; 1 empty `()` (F-05/F-09) |
| `lat.md/tests/unit-scoring.md` | 3 | yes | clean |
| `lat.md/tests/unit-scripts.md` | 6 | yes | clean |
| `lat.md/tests/unit-season.md` | 10 | yes | clean |
| `lat.md/tests/unit-tools.md` | 53 | yes | 17 empty `()`; stale count (F-07) |
| `lat.md/tests/unit-validity.md` | 12 | yes | target of proposed new leaf (F-01c) |
| **Total** | **785** | — | — |

## Leading-paragraph checks

- **All 785 leaf sections have a non-empty leading paragraph.** 0 empty.
- **All 785 leading paragraphs are ≤250 plain characters.** 0 over the limit.
- Prior F-05 is **fixed**: `lat.md/tests/unit-engine.md:1915` `## P0 contract integrity` paragraph at `:1917` now measures **243** chars (was 321). Text (verified): `Verifies P0 contract integrity: caller floor/basis terms are clamped, calibrated fees resist overrides, shortfalls set a default marker and buyback payable, appeals need evidence, force-majeure reads share state, and shrink is not a shortfall.`
- Every leaf also carries a `Covers [[tests/…]] with N tests.` line; all such target files exist (0 missing).

## Remaining hygiene issues found in this pass

| ID | Location | Issue |
|---|---|---|
| F-05 | `lat.md/tests/unit.md:41` | `${f} matches ${re.source}: false` — unexpanded template residue |
| F-05 | `lat.md/tests/unit-runner.md:305` | `${executionPath} path: ticks === days * 4` |
| F-05 | `lat.md/tests/unit-persistence.md:65` | `migrates schema version ${version}` |
| F-09 | `lat.md/tests/unit-engine.md:807` | `## / chains data, walking and season orchestration` — stray `/` |
| F-09 | `lat.md/tests/unit-engine.md:1945` | `## / action-tool execution` — stray `/` |
| F-09 | 24 headings (6 in `unit-engine.md`, 17 in `unit-tools.md`, 1 in `unit-runner.md`) | empty ` ()` suffix |

No leading-paragraph change is required to satisfy the size rule; the remaining items are truthfulness/hygiene and are handled in step 5.

## Evidence

- Direct parse of all `lat.md/tests/*.md` (script kept at `/tmp/opencode/audit_spec2.py`).
- `grep -rn 'require-code-mention' lat.md/` → 17 hits in per-suite files; none in `tests.md`.
- `grep -rn '\${' lat.md/tests/*.md` → the 3 residue lines above.
- `grep -rn '^## / ' lat.md/tests/*.md` → the 2 stray-slash headings above.
