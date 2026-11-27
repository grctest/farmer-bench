# Step 1 — Spec inventory

Enumerate every leaf spec section and check its overview: ≤250 characters (excluding wiki links) and a statement of what the test verifies and why.

## Source-verified inventory

`lat.md/tests/tests.md:1-21` is the root index; it links 17 suite specs and has no `##` leaf sections. It has **no frontmatter** — line 1 is `# Test specifications`. This contradicts the prompt statement and `lat.md/testing.md:17,21`, which say the root spec and every leaf-bearing spec carry `require-code-mention: true`.

Per-suite leaf counts (`grep -c '^## '`, source-verified):

| Spec file | Leaf `##` sections | Frontmatter line 1 |
|---|---:|---|
| `lat.md/tests/unit-engine.md` | 513 | `# Engine unit tests` — **absent** |
| `lat.md/tests/unit-runner.md` | 77 | `---` (present) |
| `lat.md/tests/unit-tools.md` | 53 | `---` |
| `lat.md/tests/unit-providers.md` | 26 | `---` |
| `lat.md/tests/unit-catalog.md` | 23 | `---` |
| `lat.md/tests/property-engine.md` | 18 | `---` |
| `lat.md/tests/unit-persistence.md` | 14 | `---` |
| `lat.md/tests/unit-validity.md` | 13 | `---` |
| `lat.md/tests/unit-core.md` | 12 | `---` |
| `lat.md/tests/unit-season.md` | 10 | `---` |
| `lat.md/tests/unit-engine.md` siblings (`unit-cli`, `unit-scoring`, `unit-scripts`, `property-core`, `golden`, `integration`) | 2–6 each | `---` |
| `lat.md/tests/tests.md`, `lat.md/tests/unit.md` | 0 / 0 | no frontmatter (indexes) |

`lat.md/tests/golden.md:1-8` is the model example: frontmatter, a one-sentence overview, then leaf sections that each begin with a `Verifies …` sentence and a `Covers [[tests/…]] with N tests.` line. `lat.md/tests/unit-engine.md:5-9` follows the same shape (`## spatial weather and climate regimes` → `Verifies …` → `Covers [[tests/unit/engine/agronomy-environment-depth.test.ts]] with 6 tests.`). No sampled overview exceeded 250 characters; `lat check` also validates this rule and exited 0.

## Proposed changes

Described in [findings-and-fixes.md](findings-and-fixes.md) (F1, F2). No file was edited.
