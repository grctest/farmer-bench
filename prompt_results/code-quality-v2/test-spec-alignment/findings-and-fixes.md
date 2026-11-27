# Findings and fixes — test-spec alignment

Severity-ranked. All fixes are **proposals only**; no source, test, config, or `lat.md/` file was changed.

## F1 — HIGH — the largest spec file is outside the enforcement gate

**Evidence (source-verified):** `lat.md/tests/unit-engine.md:1` is `# Engine unit tests` with no YAML frontmatter; every other leaf-bearing per-suite spec starts with `---` carrying `lat.require-code-mention: true`. The file has 513 `##` leaf sections plus `###` children. `node_modules/@lat.md/core/dist/cli/check.js:295-308` skips any file whose `frontmatter.requireCodeMention` is falsy before checking that every leaf appears in `mentionedSections`. **Runtime-probed:** `lat check` exited 0, so the skip is effective in practice.

**Impact:** adding a test group under `tests/unit/engine/**` without a spec, or deleting all `@lat:` comments in that file, does not fail `lat check`. This is exactly the rot the prompt's governance model is meant to prevent, and it applies to ~63% of the spec surface.

**Exact fix:** prepend to `lat.md/tests/unit-engine.md`:
```
---
lat:
  require-code-mention: true
---
```
Then run `lat check`; resolve each reported missing leaf with a `// @lat: [[unit-engine#Engine unit tests#<leaf>]]` comment placed immediately above the covering `test(...)` in the matching `tests/unit/engine/*.test.ts` file. Do not delete any test or spec to clear the errors.

## F2 — MEDIUM — docs assert frontmatter that does not exist

**Evidence (source-verified):** `lat.md/testing.md:17,21` state that `require-code-mention: true` appears on each leaf-bearing spec and that the root spec has it; `lat.md/tests/tests.md:1` and `lat.md/tests/unit-engine.md:1` have none. The prompt itself repeats the stale claim about `tests.md`.

**Exact fix:** either apply F1 plus add frontmatter to `lat.md/tests/tests.md` (harmless: it has no leaf sections), or rewrite `lat.md/testing.md:17,21` to say the gate is opt-in per file and name the current exceptions. Prefer the latter if F1 cannot be validated immediately.

## F3 — LOW — inconsistent link specificity in `unit-engine.md` backlinks

**Evidence (source-verified):** 484 `@lat:` refs use `unit-engine#Engine unit tests#<leaf>` while 32 use `unit-engine#<leaf>` (e.g. `tests/unit/engine/worker-performance.test.ts:1`). Both resolve, but the AGENTS.md/Testing guidance asks for the narrowest stable form and a stable root heading keeps links unambiguous if the title changes.

**Exact fix:** rewrite the 32 short-form targets in `tests/unit/engine/**` to the three-part form, preserving aliases and placement. Mechanical, behaviour-neutral change; re-run `lat check` after.

## F4 — LOW — `lat.md/testing.md:19` overstates describe-level granularity

**Evidence (source-verified):** the prose says "Each top-level `describe` carries a `// @lat:` backlink", but `tests/unit/engine/agronomy-environment-depth.test.ts:99,199,265,…` place backlinks at individual `test(...)` calls, and `tests/unit/engine/livestock-husbandry-cash.test.ts:45,60,82` at `###` child specs.

**Exact fix:** change the sentence to "Each top-level `describe` maps to a spec leaf, with `@lat:` comments placed at the covering test (or at each child test when the leaf has `###` subsections)."

## F5 — MEDIUM — `bun run check` is not green; docs claim all gates green

**Evidence (runtime-probed):** `bun run check` EXIT=1 at `file-size`: `scripts/file-size-baseline.json:301-302` records 2374/3466 lines for `src/farmbench/engine/observe-alerts.ts` / `observe-views.ts`, while the committed files have 2375/3467 (`git diff` empty); two concurrent-agent `prompt_results/...` artifacts are also over 1500 lines. `bun run cycles` EXIT=1 with a 71-module engine SCC. `lat.md/code-quality-improvements.md:33` says "All 15 individual gates are green".

**Exact fix:** refresh those two baseline entries (plus shrink or exclude oversized audit artifacts), repair the runtime cycle per the architecture audit, then update `lat.md/code-quality-improvements.md:33` only after a green `bun run check` is actually observed. No assertion or test should be relaxed to reach that state.
