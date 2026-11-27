# Step 4 — Leading paragraphs (prompt §3.4)

Confirm every section, including new ones, has a one-sentence overview of at most 250 characters before any child headings.

## Method

Read-only scanner (`/tmp/opencode/lat-audit/paras.cjs`) parsed every heading (H1–H6) in all 75 `lat.md/**/*.md` files (61 non-test + 14 test docs), took the first non-empty paragraph after each heading, stripped `[[...]]` link content and backticks, and measured length per `AGENTS.md`'s ≤250-character rule. Fenced code blocks were excluded.

## Result

```
=== LEADING PARAGRAPHS > 250 ===
=== MISSING LEADING PARAGRAPHS ===
```

**No violations in current docs.** The prior audit's F-08 (`lat.md/agent-readiness.md:63`, 489 chars) is **fixed**: current line 63 heading `## V3 findings remediation (current implemented state)` is followed at line 65 by a 159-character paragraph:

> Locally implementable V3 findings were fixed in the engine and tools: birth-year crash, fraction-kg lots, plan-amendment invariants, caller-controlled auction fees, `bin_entry` validation, duplicate notice ids, winterisation, spray residues.

The second prior violation (`lat.md/tests/unit-engine.md:1915`, 321 chars) is also no longer reported by the scanner. Because `lat.md/tests/**` is guardrailed by this prompt, this was observed but not treated as an in-scope fix target.

## Caveat

The scanner's paragraph extraction approximates `lat check`'s exact parser. The authoritative `lat check` tool could not produce detailed output in this environment (see [step-6-validation.md](step-6-validation.md)); re-run it in a stable-filesystem environment before treating this step as fully closed. No overlong or missing leading paragraph was found by the independent measurement, so **no leading-paragraph edits are proposed**.
