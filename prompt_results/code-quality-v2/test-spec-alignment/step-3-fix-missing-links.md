# Step 3 — Fix missing links

Describe (do not apply) fixes for uncovered test groups or misplaced/duplicated references.

## Proposal F1-a — restore enforcement

Add, at the very top of `lat.md/tests/unit-engine.md`, the same frontmatter used by `lat.md/tests/unit-core.md:1-4` and `lat.md/tests/golden.md:1-4`:

```
---
lat:
  require-code-mention: true
---
```

This makes the 513 leaf sections (and their `###` children) subject to `node_modules/@lat.md/core/dist/cli/check.js:295-308`. **Verification requirement:** before applying, run `lat check` and resolve any newly surfaced "requires a code mention but none found" errors; the audit does not claim the file is currently fully clean under enforcement because the gate never ran on it.

## Proposal F1-b — normalise link specificity

`lat.md/testing.md:21` and the AGENTS.md syntax primer require the narrowest relevant source-symbol link. The file mixes:

- three-part links: `tests/unit/engine/agronomy-environment-depth.test.ts:99` → `[[unit-engine#Engine unit tests#spatial weather and climate regimes]]`
- two-part links: `tests/unit/engine/worker-performance.test.ts:1` → `[[unit-engine#Worker performance feedback]]`

Proposal: normalise the 32 two-part refs listed by the scanner to the three-part form (`unit-engine#Engine unit tests#<leaf>`), preserving aliases. This is cosmetic to `lat check` (both resolve) but makes the index stable if the root heading is ever renamed.

## No deletions

Per scope guardrails, no test, spec, or assertion is proposed for deletion. The 13 duplicated non-spec references are left intact because they are descriptive links, not enforced leaf backlinks.

## Blocker

This is analysis-only. Enforcement cannot be proven end-to-end without editing `lat.md/`, which the prompt forbids; the recommendation carries an explicit re-validation step for the implementer.
