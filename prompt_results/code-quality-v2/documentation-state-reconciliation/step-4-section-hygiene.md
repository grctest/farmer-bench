# Step 4 — Section hygiene

`AGENTS.md` requires every `lat.md/` section to open with a one-sentence overview of at most 250 characters (excluding wiki-link content) before any child heading, and forbids empty heading-only sections.

## Result (source-verified)

`./node_modules/.bin/lat check` → `All checks passed in 29.7s` (exit 0). No missing or over-length leading paragraph was reported across the non-test corpus read for this audit. Sampled focus sections all comply: `lat.md/cli-and-operations.md:3`, `lat.md/cli-commands.md:3`, `lat.md/validity.md:3`, `lat.md/testing-readiness.md:3`, `lat.md/lat.md:3`.

## Hygiene implication of the proposed rewrites

- D-01 edits a body paragraph of `design-decisions#Evidence over claims`; the leading paragraph at :3 is untouched.
- D-02 appends a sentence to `cli-and-operations#Command surface`; its leading paragraph at :11 is untouched.
- D-04 removes audit-inventory prose from `testing-readiness.md` but leaves the `# Testing readiness` overview at :3 and the existing child headings (`Prompt families`, `Guard coverage`, `Stress horizons and comparability`). If the "Prompt families" subsection is removed, delete the heading too rather than leaving an empty section, and keep a one-sentence replacement paragraph under the parent.
- No new section is proposed, so no new leading paragraph is needed.

`lat.md/lat.md:63-64` lists `agent-readiness` and `testing-readiness` as graph topics; if D-04 relocates that prose, keep the index entry pointing at the remaining implemented-state section rather than removing the topic wholesale.
