# Step 6 — Validation (static only)

## Operator override — validation intentionally not run

Per the hard RESOURCE RULE in the operator instructions, **no command-based
validation was executed**: no `bun`, `bun run check`, `bun test`,
`lat check`, docs generator, benchmark, git command, or shell grep was run. The
prompt's step 6 and deliverables section request attaching `bun run check`,
`bun test`, `lat check` and a final grep as evidence; those are replaced here by
**static Grep/Glob/Read evidence**, and **the live final grep was intentionally
skipped**. Consequently this audit makes no claim about runtime/test/lat-check
pass rates — only about what the files statically contain at the cited lines.

## Requested validation → static substitute

| Prompt step 6 item | Status | Static substitute / evidence |
|---|---|---|
| `bun run check` | **Skipped (operator rule)** | `package.json:15` read to identify the chain; `package.json:16` `file-size` gate inspected at `scripts/check-file-length.ts:19-101`. No pass/fail asserted. |
| `bun test` | **Skipped (operator rule)** | Test files inspected only for naming/docstrings (step 1, step 3 §3.4); no suite executed. |
| `lat check` | **Skipped (operator rule)** | Wiki links classified by target in step 2. Note: `lat.md/agent-readiness.md:49` broken prompt-folder link is gone (prior F-02 fixed); the three `wave I` backlinks at `tests/unit/engine/wave-i-certifications-programs.test.ts:46,257,444` now have real targets at `lat.md/tests/unit-engine.md:3073,3079,3085` (prior F-05 sub-issue fixed). No overall error count asserted. |
| Docs generator (`docs:tools`, `api:manifest`) | **Skipped (operator rule)** | Generated surfaces statically searched — step 5 (zero audit paths in `docs/**` and `src/**`). |
| Final grep proving zero audit-folder references in production paths | **Intentionally skipped (operator rule)** | Static tool searches enumerated in step 1; residual references enumerated in `findings-and-fixes.md`. No live final grep was run. |

## Static residual-reference inventory (production paths)

These are the concrete audit/prompt folder or output-file references found by
static search in product paths. Every line maps to a finding in
`findings-and-fixes.md`.

| Location | Reference | Finding |
|---|---|---|
| `scripts/check-file-length.ts:22,24-30` | `AUDIT_OUTPUT_PREFIXES` + comment | F-01 (HIGH) |
| `lat.md/environmental-systems.md:35` | `[[agent-environmental-readiness/IMPLEMENTATION-PLAN.md]]` | F-02 (MEDIUM) |
| `lat.md/agent-readiness.md:3,7,11,13,21,35,39,43,53,55,59,61,65,67,79,81,93,101,107,115` | audit folder / output file paths (incl. nonexistent `prompts/environmental-prompts/` at `:53`) | F-04 (MEDIUM) |
| `lat.md/testing-readiness.md:5,17` | `[[testing-readiness/README.md]]`, `[[testing_prompts/README.md]]`, `[[agent-readiness-v2/README.md]]` | F-05 (MEDIUM) |
| `tests/unit/**` (8 first-line docstrings, 4 `describe` blocks, 14 audit-named files) | `agent-readiness`, `wave-N` lineage; `lat.md/agent-readiness.md:21` glob | F-03 (MEDIUM) |
| `.gitignore:18` | `/agent-readiness` | F-06 (LOW / out of explicit scope) |
| `CHANGELOG.md:23,25,26` | `agent-readiness-v2`, `tests/unit/agent-readiness-*` | F-07 (Info — keep: history) |

Static per-area counts for the concrete audit-folder patterns:
`src` **0**, `docs` **0**, root `README.md` **0**, `CONTRIBUTING.md` **0**,
`package.json`/`biome.json`/`tsconfig.json`/`release-manifest.json` **0**,
`scripts` **1 file** (7 literals + comment), `tests` **8 docstring files** (+ filename
lineage), `lat.md` **4 files** (concrete references), `.gitignore` **1**,
`CHANGELOG.md` **1 file**.

## Legitimate documented concepts (distinguished, not findings)

- **`scenario`** — `src/farmbench/runner/scenario-library.ts:1,30,66,463,467,524-577`,
  `src/farmbench/core/rng.ts:20`, `src/farmbench/runner/results.ts:149`: benchmark
  scenario definitions and RNG streams (C-01).
- **`prompt`** — provider prompt construction under `src/farmbench/providers/**` (C-02).
- **`audit` as verification** — `scripts/check-security.ts:42-75`,
  `scripts/checklist-audit.ts:36,477,500`, chain/NAV audits (C-03).
- **`readiness` as domain predicate** — `tests/unit/engine/bees.test.ts:717`,
  `livestock-breeding-health.test.ts:677`, `phenology-maturity-sweep.test.ts:425` (C-04).
- **Readiness as design intent** — `lat.md/lat.md:62-63`,
  `lat.md/validity-evidence.md:19`, `lat.md/code-quality-improvements.md:3` (C-05/C-06);
  the readiness concept docs remain sanctioned homes provided their literal
  artifact paths are reworded (C-08).
- **Immutable history** — `CHANGELOG.md:23,25,26` (C-07).

Distinction rule (step 2): a reference is a finding only if it names/links/baselines
a prompt folder or audit output folder/file; a word describing an implemented
capability or verification activity is kept.

## Environment / scope blockers (out of scope for this audit)

- The prompt folders and audit output folders themselves are large and numerous;
  the prompt forbids deleting or altering them, and this audit does not.
- `scripts/file-size-baseline.json` is now clean but the skip behavior was moved
  into a production script (F-01); fully removing audit names from product paths
  requires the `.gitignore` consolidation, which is a config decision recorded as
  a proposal, not an applied change.
- Test-file renames (F-03) require a coordinated sweep of citations in other
  audit reports; those reports are out of scope and were not modified.
- No command validation means pass/fail status of `bun run check`, `bun test` and
  `lat check` is **not established** by this report.
