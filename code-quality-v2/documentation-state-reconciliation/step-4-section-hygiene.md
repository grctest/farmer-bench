# Step 4 — Section hygiene

This step checks the AGENTS.md structural rule across the non-test `lat.md/` docs: every section must have a leading paragraph of at most 250 characters (excluding `[[wiki link]]` content), and no section may be an empty heading whose content is only child headings.

## Method

A read-only Python pass (`/var/tmp/docstate_struct.py`, outside the repository) enumerated all 61 `lat.md/*.md` files, excluding `lat.md/tests/**` and `lat.md/.cache/**` as required by the prompt. For each ATX heading it measured the first non-blank body line after stripping wiki links, and flagged bodies that begin with another heading, list, table, or code fence.

## Results

| Check | Result |
|---|---|
| Non-test docs scanned | 61 |
| Empty-heading-with-children violations | 0 |
| Missing leading paragraph | 0 |
| Leading paragraph > 250 chars | 0 |

Raw output: `hygiene issues: 0` (see [validation-evidence.md](validation-evidence.md)).

## Drift versus the earlier audit

The prior audit reported one violation at `lat.md/agent-readiness.md:63` (`## V3 findings remediation (current implemented state)`) with a 489-character lead. That passage has since been rewritten: the current lead at `lat.md/agent-readiness.md:65` measures **241 characters** after wiki links are stripped, within the limit. The second paragraph at `:67` is 378 characters, but the rule measures the *first* paragraph, so it is not a violation.

No new hygiene defect was introduced by the current tree. Because this pass is analysis-only, no section was rewrapped to force a result.

## Cross-check with `lat check`

`lat_check` (MCP tool) returned only `Check failed` with no diagnostics, and no `lat` CLI is installed (`command -v lat` is empty). `.opencode/plugins/lat.ts:5-9` shows the plugin shells out to an external `lat` binary with a 30-second timeout and swallows errors, so the tool result is not evidence of a documentation defect. The manual pass above is the reproducible substitute. See [step 6](step-6-validation.md).
