# Step 3 — Preserve coverage

Step 3 of the prompt: never delete a comment to "clean up"; coverage stays at
~100% (CONTRIBUTING.md:36).

## 3.1 Finding: coverage is intact but not *enforced*

No comment deletion was found and none is proposed. All prior Priority-1
replacements are additions of intent text to an existing comment, so the count
of documented declarations did not fall.

However, the mechanism that is supposed to guarantee this is not wired into the
validation chain:

- `scripts/check-docs-coverage.ts` exists and scans `src/farmbench/**/*.ts` for
  `export (async) (function|const|interface|type|class|enum|abstract class)` and
  checks that the nearest preceding block ends with `*/`.
- Its default threshold is **`--min=60`**, not the ~100% claimed in
  CONTRIBUTING.md, and `package.json#scripts` has **no script** that invokes it
  (`bun run check` chains lint, file-size, function-size, types, arch, orphans,
  unused-exports, floating-promises, cycles, catalog, realities, checklist,
  security, methodology, api, release, reference, test — no docs-coverage step).
- The script only checks *presence* of a `*/`-terminated comment. The truncated
  `/** Every exploit bot named by */` at `validity/exploits.ts:142` therefore
  passes it as "documented". It cannot detect restatements, missing
  Purpose/Owner/Sync, or dangling fragments.
- `hasDocComment()` skips blank lines but does not inspect content, so a
  future deletion followed by an unrelated `/** */` above the export would also
  pass.

This is a process gap in scenarios 3 and 6, recorded as finding **F-13**.

## 3.2 Proposed fix (text only; needs separate authorization because it touches scripts/config)

1. Add an npm/bun script, e.g. `"docs-coverage": "bun run scripts/check-docs-coverage.ts --min=95"`,
   and insert it into `scripts.check` before `test`.
2. Extend `hasDocComment()` (or add a companion check) to fail on fragments that
   close without a terminating clause — e.g. a `*/` block whose last line ends in
   a preposition/article (`by`, `of`, `the`, `and`, `to`, `for`, `with`, `a`).
   That would have caught `EXPLOIT_BOT_IDS`.
3. Optionally add a lightweight heuristic that flags new exported constants whose
   entire doc comment matches `Shared|Named|Structured … used across|exchanged
   between` so Priority-2 restatements cannot be reintroduced unnoticed.
4. Do **not** change the comment-only refactor scope; treat 1–3 as a separate
   tooling request.

## 3.3 Verification performed

- Read `scripts/check-docs-coverage.ts` in full (after retrying an EIO).
- Grepped `package.json`: only `docs` (typedoc) and `docs:tools` exist; no
  docs-coverage entry.
- Attempted to run the coverage script directly; it aborted on EIO before
  printing a percentage — see [validation-evidence.md](validation-evidence.md).
  No exact current coverage number can be certified in this environment.
