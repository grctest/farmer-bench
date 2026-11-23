# Step 4 — Section hygiene

This step checks the AGENTS.md structural rule across all non-test `lat.md` docs: **every section must have a leading paragraph of at most 250 characters** (excluding `[[wiki link]]` content), and no section may be an empty heading whose content is only child headings.

## Method

A read-only Python pass enumerated all 59 `lat.md/*.md` files (excluding `lat.md/tests/**` and `lat.md/.cache/**`), matched ATX headings, skipped blank lines, and measured the first non-heading paragraph after each heading with wiki links and markdown links stripped. Files were not modified.

## Results

| Check | Result |
|---|---|
| Non-test docs scanned | 59 |
| Headings checked | all (across the 59 docs) |
| Empty-heading-with-children violations | 0 |
| Missing leading paragraph | 0 |
| Leading paragraph > 250 chars | 1 |

### The one violation

- **File/section:** `lat.md/agent-readiness.md:63` — `## V3 findings remediation (current implemented state)`.
- **Measured lead:** 489 characters after stripping wiki/markdown links (`lat.md/agent-readiness.md:65`).
- **Text:** begins "The v3 audits' locally implementable findings were implemented across the engine and tools. Critical crashes and mints were fixed: …" and ends "… and spray residues survive work-order settlement."
- **Second paragraph** (`:67`) is another 489-char-class block; the *first* paragraph is what the rule measures, but both are candidates for tightening.
- **Why it matters:** this lead is used by `lat` search results and RAG context; 489 chars defeats the ≤250 guarantee and is the only structural violation found.
- **Proposed replacement text:** in [findings-and-fixes.md](findings-and-fixes.md), F-11.

## Cross-check with `lat check`

`lat_check` (MCP tool) returned only `Check failed` with no diagnostics, and no `lat` CLI is installed in this environment (`lat: command not found`). The manual pass above is the reproducible substitute; it found exactly one structural defect. The broken link from [step 5](step-5-link-continuity.md) and the unresolvable `[[section]]` placeholder are the other two likely contributors to the tool's failure. This audit did **not** edit `lat.md/` to make `lat check` pass.
