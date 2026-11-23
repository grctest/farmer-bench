# Step 4 — Leading paragraphs (one-sentence, ≤250 characters)

This step confirms every section has a concise overview before child headings or other block content, per `AGENTS.md` and `lat.md/testing.md` conventions.

## Rule and method

`lat check` enforces a leading paragraph of at least one sentence and at most 250 characters, excluding `[[wiki link]]` content. An independent script re-checked all non-test `lat.md` headings by measuring the first non-empty line after each heading with wiki links stripped:

```text
lat.md/agent-readiness.md:63 len=489 :: The v3 audits' locally implementable findings were implemented across the engine and tools
```

No other non-test section violated the rule. `lat check` additionally reported one violation inside `lat.md/tests/**` (excluded from this audit's scope by the spec's guardrail).

## `lat check` evidence

```text
lat.md/agent-readiness.md:63: section
  "lat.md/agent-readiness#Agent readiness audits#V3 findings remediation (current implemented state)"
  leading paragraph is 489 characters (max 250, excluding [[wiki links]]).

lat.md/tests/unit-engine.md:1915: section
  "lat.md/tests/unit-engine#Engine unit tests#P0 contract integrity"
  leading paragraph is 321 characters (max 250, excluding [[wiki links]]).
```

## Proposed fix (in scope)

File: `lat.md/agent-readiness.md`, section `V3 findings remediation (current implemented state)` (heading at `:63`, paragraph at `:65`).

Replace the 489-character opening paragraph with this 223-character overview, then move the detailed enumeration into subsequent paragraphs (already present at `:67`):

```markdown
V3 audits' locally implementable findings were implemented across engine and tools: crashes, mints, invalid lots, notice-id duplication and spray-residue loss. Profitability floors and calibration remain external-data work.
```

This keeps the same two ideas (fixes landed; economic calibration remains) while satisfying the ≤250-character gate. No link or section id changes.

## Out-of-scope fix (recorded only)

`lat.md/tests/unit-engine.md:1915` (`P0 contract integrity`) is a 321-character paragraph. The spec forbids editing `lat.md/tests/**`, so this is recorded for the test-spec owner (see finding F-10) and not proposed for this prompt's implementation scope.

## New sections

None are proposed in this audit; therefore no new leading paragraphs are needed.
